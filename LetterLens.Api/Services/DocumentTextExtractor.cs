using System.Text.RegularExpressions;
using LetterLens.Api.Configuration;
using LetterLens.Api.Exceptions;
using LetterLens.Api.Models;
using LetterLens.Api.Services.Interfaces;
using Microsoft.Extensions.Options;
using UglyToad.PdfPig;
using UglyToad.PdfPig.DocumentLayoutAnalysis.TextExtractor;
using UglyToad.PdfPig.Exceptions;

namespace LetterLens.Api.Services;

/// <summary>Extracts text from PDFs (embedded text first, OCR only for pages lacking it) and images (OCR). Everything is processed in memory; nothing is written to disk.</summary>
public sealed partial class DocumentTextExtractor(
    IOcrClient ocr,
    IOptions<DocumentProcessingOptions> options,
    ILogger<DocumentTextExtractor> logger) : IDocumentTextExtractor
{
    private const double LowConfidenceWordRatio = 0.1;

    private DocumentProcessingOptions Options => options.Value;

    public async Task<ExtractedDocument> ExtractAsync(Stream stream, DocumentFileKind kind, CancellationToken cancellationToken)
    {
        using var buffer = new MemoryStream();
        await stream.CopyToAsync(buffer, cancellationToken);
        var bytes = buffer.ToArray();

        if (bytes.Length == 0)
        {
            throw new DocumentProcessingException("EMPTY_DOCUMENT", "The uploaded file is empty.", StatusCodes.Status400BadRequest);
        }

        if (!DocumentFileTypes.MatchesSignature(kind, bytes))
        {
            throw new DocumentProcessingException("UNSUPPORTED_FILE_TYPE",
                kind == DocumentFileKind.Pdf ? "The file content is not a PDF." : "The file content does not match its image type.",
                StatusCodes.Status415UnsupportedMediaType);
        }

        return kind == DocumentFileKind.Pdf
            ? await ExtractPdfAsync(bytes, cancellationToken)
            : await ExtractImageAsync(bytes, kind, cancellationToken);
    }

    private async Task<ExtractedDocument> ExtractPdfAsync(byte[] bytes, CancellationToken ct)
    {
        var embedded = ReadEmbeddedText(bytes);
        var warnings = new List<string>();

        var needsOcr = embedded
            .Where(p => p.Text.Count(char.IsLetterOrDigit) < Options.MinUsablePageCharacters)
            .Select(p => p.Number)
            .ToList();

        IReadOnlyDictionary<int, OcrPage> ocrPages = new Dictionary<int, OcrPage>();
        if (needsOcr.Count > 0)
        {
            logger.LogInformation("OCR required for {OcrPageCount} of {PageCount} PDF pages", needsOcr.Count, embedded.Count);
            var result = await ocr.ReadAsync(bytes, DocumentFileTypes.ContentType(DocumentFileKind.Pdf), needsOcr, ct);
            ocrPages = result.Where(p => needsOcr.Contains(p.PageNumber)).GroupBy(p => p.PageNumber).ToDictionary(g => g.Key, g => g.First());
        }

        var pages = new List<PageText>();
        foreach (var (number, text) in embedded)
        {
            if (!needsOcr.Contains(number))
            {
                pages.Add(new PageText(number, text));
                continue;
            }

            var ocrText = ocrPages.TryGetValue(number, out var ocrPage) ? Normalize(ocrPage.Text) : string.Empty;
            if (ocrText.Length == 0)
            {
                warnings.Add($"Page {number}: no text could be extracted.");
                pages.Add(new PageText(number, text));
            }
            else
            {
                pages.Add(BuildOcrPage(number, ocrText, ocrPage!.WordConfidences, warnings));
            }
        }

        return Finish(pages, warnings);
    }

    private async Task<ExtractedDocument> ExtractImageAsync(byte[] bytes, DocumentFileKind kind, CancellationToken ct)
    {
        var result = await ocr.ReadAsync(bytes, DocumentFileTypes.ContentType(kind), null, ct);
        if (result.Count > Options.MaxPages)
        {
            throw PageLimit();
        }

        var warnings = new List<string>();
        var pages = new List<PageText>();
        foreach (var page in result)
        {
            var text = Normalize(page.Text);
            if (text.Length == 0)
            {
                warnings.Add($"Page {page.PageNumber}: no text could be extracted.");
                pages.Add(new PageText(page.PageNumber, string.Empty, ExtractionMethod.Ocr));
            }
            else
            {
                pages.Add(BuildOcrPage(page.PageNumber, text, page.WordConfidences, warnings));
            }
        }

        return Finish(pages, warnings);
    }

    private List<(int Number, string Text)> ReadEmbeddedText(byte[] bytes)
    {
        try
        {
            using var pdf = PdfDocument.Open(bytes);
            if (pdf.NumberOfPages > Options.MaxPages)
            {
                throw PageLimit();
            }

            var pages = new List<(int, string)>();
            foreach (var page in pdf.GetPages())
            {
                pages.Add((page.Number, Normalize(ContentOrderTextExtractor.GetText(page))));
            }

            if (pages.Count == 0)
            {
                throw new DocumentProcessingException("UNREADABLE_DOCUMENT", "The PDF contains no pages.", StatusCodes.Status422UnprocessableEntity);
            }

            return pages;
        }
        catch (DocumentProcessingException)
        {
            throw;
        }
        catch (PdfDocumentEncryptedException ex)
        {
            throw new DocumentProcessingException("ENCRYPTED_PDF", "Encrypted or password-protected PDFs are not supported.",
                StatusCodes.Status422UnprocessableEntity, ex);
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "PDF extraction failed ({ExceptionType})", ex.GetType().Name);
            throw new DocumentProcessingException("MALFORMED_PDF", "The PDF could not be read. It may be corrupted or malformed.",
                StatusCodes.Status422UnprocessableEntity, ex);
        }
    }

    private PageText BuildOcrPage(int number, string text, IReadOnlyList<double> wordConfidences, List<string> warnings)
    {
        double? confidence = wordConfidences.Count > 0 ? wordConfidences.Average() : null;
        var threshold = Options.LowConfidenceThreshold;
        var lowWords = wordConfidences.Count(c => c < threshold);
        var isLow = confidence is { } c && (c < threshold || (double)lowWords / wordConfidences.Count >= LowConfidenceWordRatio);

        if (isLow)
        {
            warnings.Add($"Page {number}: OCR confidence is low. Verify dates, amounts, names and reference numbers against the original document.");
        }

        return new PageText(number, text, ExtractionMethod.Ocr, confidence, isLow);
    }

    private static ExtractedDocument Finish(List<PageText> pages, List<string> warnings)
    {
        if (pages.All(p => p.Text.Length == 0))
        {
            throw new DocumentProcessingException("NO_EXTRACTABLE_TEXT",
                "No meaningful text could be extracted from the document.", StatusCodes.Status422UnprocessableEntity);
        }

        return new ExtractedDocument(pages.OrderBy(p => p.PageNumber).ToList(), HasPageNumbers: true) { Warnings = warnings };
    }

    private DocumentProcessingException PageLimit() =>
        new("PAGE_LIMIT_EXCEEDED", $"The document exceeds the maximum of {Options.MaxPages} pages.", StatusCodes.Status422UnprocessableEntity);

    internal static string Normalize(string text)
    {
        var lines = text.Replace("\r\n", "\n").Replace('\r', '\n').Split('\n')
            .Select(l => HorizontalWhitespace().Replace(l, " ").Trim());
        var joined = string.Join('\n', lines);
        return ExcessNewlines().Replace(joined, "\n\n").Trim();
    }

    [GeneratedRegex(@"[ \t\u00A0\f\v]+")]
    private static partial Regex HorizontalWhitespace();

    [GeneratedRegex(@"\n{3,}")]
    private static partial Regex ExcessNewlines();
}
