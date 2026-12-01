namespace LetterLens.Api.Models.Requests;

/// <summary>
/// Multipart form request. If both <see cref="File"/> and <see cref="Text"/> are supplied, the file takes precedence and the text is ignored.
/// </summary>
public sealed class AnalysisRequest
{
    /// <summary>Optional PDF file (max 10 MB).</summary>
    public IFormFile? File { get; set; }

    /// <summary>Optional pasted document text (max 90,000 characters).</summary>
    public string? Text { get; set; }

    /// <summary>Output language code: en, nl, de, fr, es or hi.</summary>
    public string? OutputLanguage { get; set; }
}
