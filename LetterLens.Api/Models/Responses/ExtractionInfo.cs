namespace LetterLens.Api.Models.Responses;

/// <summary>How the document text was obtained. Contains no document content.</summary>
public sealed record ExtractionInfo(
    string Method,
    int PageCount,
    IReadOnlyList<PageExtractionInfo> Pages,
    IReadOnlyList<string> Warnings)
{
    public static ExtractionInfo From(ExtractedDocument document) => new(
        Label(document.Method),
        document.PageCount,
        document.Pages.Select(p => new PageExtractionInfo(p.PageNumber, Label(p.Method), p.Confidence, p.IsLowConfidence, p.Text.Length)).ToList(),
        document.Warnings);

    private static string Label(ExtractionMethod method) => method == ExtractionMethod.Ocr ? "OCR" : method.ToString();
}

/// <summary>Confidence is 0-1 and null when the extraction method does not provide one.</summary>
public sealed record PageExtractionInfo(int PageNumber, string Method, double? Confidence, bool LowConfidence, int CharacterCount);

public sealed record EvidenceReference(int? PageNumber, string Excerpt);
