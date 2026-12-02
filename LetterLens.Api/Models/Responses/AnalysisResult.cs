namespace LetterLens.Api.Models.Responses;

/// <summary>
/// Document-centric explanation. All content is untrusted AI output and must not be rendered as HTML.
/// ActionItems, AttentionLevel and RequiresAction are optional supporting information kept for frontend compatibility.
/// DocumentText is the extracted text (with [Page N] markers) that the client may keep in memory and send to the ask/compare endpoints; it is never stored by the API.
/// </summary>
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
    string Disclaimer,
    string? Recipient = null,
    string? AttentionLevel = null,
    bool RequiresAction = false,
    IReadOnlyList<EvidenceReference>? EvidenceReferences = null,
    ExtractionInfo? Extraction = null,
    IReadOnlyList<string>? KeyInformation = null,
    IReadOnlyList<ConditionOrObligation>? ConditionsAndObligations = null,
    string? DocumentText = null);

/// <summary>Kind is Stated (explicit in the document) or PossibleImplication (not stated by the document).</summary>
public sealed record Consequence(string Description, string? Evidence, string? Kind = null, int? PageNumber = null);

/// <summary>Kind is ExplicitRequirement, Request, Condition or Recommendation. Only ExplicitRequirement is an obligation stated by the document.</summary>
public sealed record ConditionOrObligation(string Description, string? Kind, string? Evidence, int? PageNumber);
