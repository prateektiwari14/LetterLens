namespace LetterLens.Api.Models.Responses;

/// <summary>
/// Deadline is the original deadline wording; DueDate is an ISO date only when explicitly determinable.
/// ActionType is ExplicitRequirement or SuggestedAction. Completed is client-side state and always false from the API.
/// </summary>
public sealed record ActionItem(
    string Description,
    string? Deadline,
    string? Evidence,
    int? PageNumber,
    string? Priority = null,
    string? Reason = null,
    string? ActionType = null,
    string? DueDate = null,
    bool Completed = false);
