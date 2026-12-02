namespace LetterLens.Api.Models.Responses;

/// <summary>ConfidenceNote explains uncertainty (ambiguity or OCR doubt). NeedsVerification is true when the exact date must be checked.</summary>
public sealed record ImportantDate(
    string Description,
    string? Date,
    string? OriginalDateText,
    string? Evidence,
    int? PageNumber,
    string Confidence,
    string? DateType = null,
    string? ConfidenceNote = null,
    bool NeedsVerification = false);
