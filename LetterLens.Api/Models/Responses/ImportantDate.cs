namespace LetterLens.Api.Models.Responses;

public sealed record ImportantDate(
    string Description,
    string? Date,
    string? OriginalDateText,
    string? Evidence,
    int? PageNumber,
    string Confidence);
