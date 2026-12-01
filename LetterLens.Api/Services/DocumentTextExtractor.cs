using System.Text;
using System.Text.RegularExpressions;
using LetterLens.Api.Exceptions;
using LetterLens.Api.Models;
using LetterLens.Api.Services.Interfaces;
using UglyToad.PdfPig;
using UglyToad.PdfPig.DocumentLayoutAnalysis.TextExtractor;
using UglyToad.PdfPig.Exceptions;

namespace LetterLens.Api.Services;

public sealed partial class DocumentTextExtractor(ILogger<DocumentTextExtractor> logger) : IDocumentTextExtractor
{
    private static readonly byte[] PdfSignature = "%PDF-"u8.ToArray();

    public ExtractedDocument ExtractFromPdf(Stream pdfStream)
    {
        var buffered = new MemoryStream();
        pdfStream.CopyTo(buffered);
        buffered.Position = 0;

        using (buffered)
        {
            EnsurePdfSignature(buffered);

            try
            {
                using var pdf = PdfDocument.Open(buffered);
                var pages = new List<PageText>();
                foreach (var page in pdf.GetPages())
                {
                    pages.Add(new PageText(page.Number, Normalize(ContentOrderTextExtractor.GetText(page))));
                }

                if (pages.Count == 0 || pages.All(p => p.Text.Length == 0))
                {
                    throw new DocumentProcessingException("NO_EXTRACTABLE_TEXT",
                        "The PDF does not contain extractable text. It may be a scanned document; OCR is not supported in this version.",
                        StatusCodes.Status422UnprocessableEntity);
                }

                return new ExtractedDocument(pages, HasPageNumbers: true);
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
    }

    private static void EnsurePdfSignature(Stream stream)
    {
        Span<byte> header = stackalloc byte[5];
        var read = stream.Read(header);
        stream.Position = 0;
        if (read < PdfSignature.Length || !header.SequenceEqual(PdfSignature))
        {
            throw new DocumentProcessingException("UNSUPPORTED_FILE_TYPE", "The file content is not a PDF.", StatusCodes.Status415UnsupportedMediaType);
        }
    }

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
