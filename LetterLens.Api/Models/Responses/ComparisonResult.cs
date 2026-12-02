namespace LetterLens.Api.Models.Responses;

/// <summary>Document is the 1-based index or name of the document the excerpt comes from.</summary>
public sealed record DocumentExcerpt(string Document, int? PageNumber, string Excerpt);

public sealed record ComparisonPoint(string Description, IReadOnlyList<string> Documents, IReadOnlyList<DocumentExcerpt> Evidence);

/// <summary>
/// Category: AddedInformation, MissingInformation, ChangedDate, ChangedAmount, ChangedName, ChangedTerms or Other.
/// Basis: Explicit (visible in the texts) or Interpretative. Status is always an observed difference between the supplied texts, never a confirmed legal change.
/// </summary>
public sealed record DocumentDifference(
    string Category,
    string Description,
    IReadOnlyList<string> DocumentsInvolved,
    IReadOnlyList<int> PageNumbers,
    IReadOnlyList<DocumentExcerpt> Excerpts,
    string Basis,
    string? Significance,
    bool PotentiallySignificant);

public sealed record ComparisonResult(
    string OverallSummary,
    bool ComparedReliably,
    string? ReliabilityNote,
    IReadOnlyList<ComparisonPoint> Similarities,
    IReadOnlyList<DocumentDifference> Differences,
    IReadOnlyList<string> PotentiallySignificantChanges,
    IReadOnlyList<string> Uncertainties,
    IReadOnlyList<string> DocumentNames,
    string OutputLanguage,
    string Disclaimer);
