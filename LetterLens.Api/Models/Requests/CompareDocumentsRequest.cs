using LetterLens.Api.Models.Responses;

namespace LetterLens.Api.Models.Requests;

/// <summary>DocumentText should be the text returned by analysis/extract (with [Page N] markers). Extraction is optional metadata.</summary>
public sealed class ComparisonDocument
{
    public string? DocumentName { get; set; }

    public string? DocumentText { get; set; }

    public ExtractionInfo? Extraction { get; set; }
}

public sealed class CompareDocumentsRequest
{
    public List<ComparisonDocument>? Documents { get; set; }

    public string? OutputLanguage { get; set; }
}
