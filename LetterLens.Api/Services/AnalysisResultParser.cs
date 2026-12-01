using System.Text.Json;
using LetterLens.Api.Exceptions;
using LetterLens.Api.Models.Responses;

namespace LetterLens.Api.Services;

public static class AnalysisResultParser
{
    private const string DefaultDisclaimer =
        "This is an AI-generated explanation and not legal, financial, medical or tax advice. Verify important details with the sender or a qualified professional.";

    private static readonly string[] Levels = ["high", "medium", "low"];

    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        NumberHandling = System.Text.Json.Serialization.JsonNumberHandling.AllowReadingFromString,
    };

    public static AnalysisResult Parse(string json, string outputLanguageCode)
    {
        AnalysisResult? raw;
        try
        {
            raw = JsonSerializer.Deserialize<AnalysisResult>(json, JsonOptions);
        }
        catch (JsonException ex)
        {
            throw Invalid(ex);
        }

        if (raw is null
            || string.IsNullOrWhiteSpace(raw.DocumentType)
            || string.IsNullOrWhiteSpace(raw.OriginalLanguage)
            || string.IsNullOrWhiteSpace(raw.Summary)
            || string.IsNullOrWhiteSpace(raw.Explanation))
        {
            throw Invalid(null);
        }

        var dates = raw.ImportantDates ?? [];
        var actions = raw.ActionItems ?? [];
        var consequences = raw.Consequences ?? [];

        if (dates.Any(d => d is null || string.IsNullOrWhiteSpace(d.Description) || !IsLevel(d.Confidence))
            || actions.Any(a => a is null || string.IsNullOrWhiteSpace(a.Description) || !IsLevel(a.Priority))
            || consequences.Any(c => c is null || string.IsNullOrWhiteSpace(c.Description)))
        {
            throw Invalid(null);
        }

        return raw with
        {
            OutputLanguage = outputLanguageCode,
            ImportantDates = dates,
            ActionItems = actions,
            Consequences = consequences,
            Uncertainties = (raw.Uncertainties ?? []).Where(u => !string.IsNullOrWhiteSpace(u)).ToList(),
            Disclaimer = string.IsNullOrWhiteSpace(raw.Disclaimer) ? DefaultDisclaimer : raw.Disclaimer,
        };
    }

    private static bool IsLevel(string? value) =>
        value is not null && Levels.Contains(value.Trim(), StringComparer.OrdinalIgnoreCase);

    private static DocumentProcessingException Invalid(Exception? inner) =>
        new("AI_INVALID_RESPONSE", "The AI service returned an invalid response.", StatusCodes.Status502BadGateway, inner);
}
