using System.Globalization;
using System.Text;

namespace LetterLens.Api.Models;

public enum ExtractionMethod
{
    PdfText,
    Ocr,
    Mixed,
}

/// <summary>Text of one page. Confidence is a 0-1 value and is null when unavailable (never assumed to be 100%).</summary>
public sealed record PageText(
    int PageNumber,
    string Text,
    ExtractionMethod Method = ExtractionMethod.PdfText,
    double? Confidence = null,
    bool IsLowConfidence = false);

/// <summary>Document text with optional page boundaries (pasted text has a single unnumbered page).</summary>
public sealed record ExtractedDocument(IReadOnlyList<PageText> Pages, bool HasPageNumbers)
{
    public IReadOnlyList<string> Warnings { get; init; } = [];

    public int PageCount => Pages.Count;

    public int CharacterCount => Pages.Sum(p => p.Text.Length);

    public ExtractionMethod Method
    {
        get
        {
            if (Pages.Count == 0)
            {
                return ExtractionMethod.PdfText;
            }

            var first = Pages[0].Method;
            return Pages.All(p => p.Method == first) ? first : ExtractionMethod.Mixed;
        }
    }

    public static ExtractedDocument FromText(string text) =>
        new([new PageText(1, text.Trim())], HasPageNumbers: false);

    /// <summary>Text representation sent to the model, with [Page N] markers when page numbers are known.</summary>
    public string ToPromptText()
    {
        if (!HasPageNumbers)
        {
            return string.Join("\n\n", Pages.Select(p => p.Text));
        }

        var sb = new StringBuilder();
        foreach (var page in Pages)
        {
            if (sb.Length > 0)
            {
                sb.Append("\n\n");
            }

            sb.Append("[Page ").Append(page.PageNumber).Append("]\n");
            if (page.Method == ExtractionMethod.Ocr)
            {
                sb.Append("[OCR text");
                if (page.Confidence is { } c)
                {
                    sb.Append(", average confidence ").Append(c.ToString("0.00", CultureInfo.InvariantCulture));
                }
                else
                {
                    sb.Append(", confidence unavailable");
                }

                sb.Append(page.IsLowConfidence ? "; LOW CONFIDENCE - verify details]\n" : "]\n");
            }

            sb.Append(page.Text);
        }

        return sb.ToString();
    }
}
