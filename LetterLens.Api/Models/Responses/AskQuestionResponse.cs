namespace LetterLens.Api.Models.Responses;

/// <summary>SufficientInformation is false when the document does not contain enough information to answer. Content is untrusted AI output.</summary>
public sealed record AskQuestionResponse(
    string Answer,
    bool SufficientInformation,
    IReadOnlyList<EvidenceReference> EvidenceReferences,
    IReadOnlyList<string> Uncertainties,
    string OutputLanguage,
    string Disclaimer);

/// <summary>Text extracted from an uploaded file, to be kept in memory by the client for ask/compare.</summary>
public sealed record ExtractedDocumentResponse(string DocumentName, string DocumentText, ExtractionInfo Extraction);
