namespace LetterLens.Api.Models.Responses;

/// <summary>Structured explanation of a document. All content is untrusted AI output and must not be rendered as HTML.</summary>
public sealed record AnalysisResult(
    string DocumentType,
    string? Sender,
    string OriginalLanguage,
    string OutputLanguage,
    string Summary,
    string Explanation,
    IReadOnlyList<ImportantDate> ImportantDates,
    IReadOnlyList<ActionItem> ActionItems,
    IReadOnlyList<Consequence> Consequences,
    string? SuggestedNextStep,
    string? SuggestedResponse,
    IReadOnlyList<string> Uncertainties,
    string Disclaimer);

public sealed record Consequence(string Description, string? Evidence);
