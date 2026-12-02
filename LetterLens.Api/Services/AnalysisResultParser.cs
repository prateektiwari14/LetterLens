using System.Text.Json;
using LetterLens.Api.Exceptions;
using LetterLens.Api.Models.Responses;

namespace LetterLens.Api.Services;

public static class AnalysisResultParser
{
    private const string DefaultDisclaimer =
        "This is an AI-generated explanation and not legal, financial, medical or tax advice. Verify important details with the sender or a qualified professional.";

    private const string ExplicitRequirement = "ExplicitRequirement";
    private const string SuggestedAction = "SuggestedAction";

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
            || actions.Any(a => a is null || string.IsNullOrWhiteSpace(a.Description) || (a.Priority is not null && !IsLevel(a.Priority)))
            || consequences.Any(c => c is null || string.IsNullOrWhiteSpace(c.Description)))
        {
            throw Invalid(null);
        }

        var normalizedActions = actions.Select(a => a with
        {
            ActionType = NormalizeActionType(a.ActionType),
            Completed = false,
        }).ToList();

        var attention = Levels.FirstOrDefault(l => string.Equals(l, raw.AttentionLevel?.Trim(), StringComparison.OrdinalIgnoreCase));

        return raw with
        {
            OutputLanguage = outputLanguageCode,
            ImportantDates = dates,
            ActionItems = normalizedActions,
            Consequences = consequences,
            AttentionLevel = attention is null ? null : char.ToUpperInvariant(attention[0]) + attention[1..],
            RequiresAction = raw.RequiresAction || normalizedActions.Any(a => a.ActionType == ExplicitRequirement),
            EvidenceReferences = (raw.EvidenceReferences ?? [])
                .Where(e => e is not null && !string.IsNullOrWhiteSpace(e.Excerpt)).ToList(),
            Extraction = null,
            DocumentText = null,
            KeyInformation = (raw.KeyInformation ?? []).Where(k => !string.IsNullOrWhiteSpace(k)).ToList(),
            ConditionsAndObligations = (raw.ConditionsAndObligations ?? [])
                .Where(c => c is not null && !string.IsNullOrWhiteSpace(c.Description))
                .Select(c => c with { Kind = NormalizeConditionKind(c.Kind) }).ToList(),
            Uncertainties = (raw.Uncertainties ?? []).Where(u => !string.IsNullOrWhiteSpace(u)).ToList(),
            Disclaimer = string.IsNullOrWhiteSpace(raw.Disclaimer) ? DefaultDisclaimer : raw.Disclaimer,
        };
    }

    /// <summary>Anything not clearly an explicit requirement is treated as a suggestion, never as an obligation.</summary>
    private static string NormalizeActionType(string? value) =>
        string.Equals(value?.Trim(), ExplicitRequirement, StringComparison.OrdinalIgnoreCase) ? ExplicitRequirement : SuggestedAction;

    private static readonly string[] ConditionKinds = ["ExplicitRequirement", "Request", "Condition", "Recommendation"];

    /// <summary>Unknown kinds fall back to Recommendation so nothing is presented as an obligation by accident.</summary>
    private static string NormalizeConditionKind(string? value) =>
        ConditionKinds.FirstOrDefault(k => string.Equals(k, value?.Trim(), StringComparison.OrdinalIgnoreCase)) ?? "Recommendation";

    private static bool IsLevel(string? value) =>
        value is not null && Levels.Contains(value.Trim(), StringComparer.OrdinalIgnoreCase);

    private static DocumentProcessingException Invalid(Exception? inner) =>
        new("AI_INVALID_RESPONSE", "The AI service returned an invalid response.", StatusCodes.Status502BadGateway, inner);
}
