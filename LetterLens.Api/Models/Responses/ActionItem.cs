namespace LetterLens.Api.Models.Responses;

public sealed record ActionItem(
    string Description,
    string? Deadline,
    string? Evidence,
    int? PageNumber,
    string Priority);
