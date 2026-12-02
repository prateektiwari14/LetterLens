using Microsoft.Extensions.Options;

namespace LetterLens.Api.Configuration;

/// <summary>Limits for the stateless Q&amp;A and comparison endpoints. Bound from the "DocumentInteraction" section.</summary>
public sealed class DocumentInteractionOptions
{
    public const string SectionName = "DocumentInteraction";

    public int MaxDocumentCharacters { get; set; } = 90_000;

    public int MaxQuestionCharacters { get; set; } = 2_000;

    /// <summary>Most recent turns kept; older turns are dropped.</summary>
    public int MaxHistoryTurns { get; set; } = 10;

    public int MaxHistoryTurnCharacters { get; set; } = 4_000;

    /// <summary>Total history characters kept; oldest turns are dropped first.</summary>
    public int MaxHistoryCharacters { get; set; } = 12_000;

    public int MinComparisonDocuments { get; set; } = 2;

    public int MaxComparisonDocuments { get; set; } = 3;

    public int MaxComparisonDocumentCharacters { get; set; } = 40_000;

    public int MaxComparisonCombinedCharacters { get; set; } = 100_000;

    /// <summary>Estimated model input budget (prompt text only).</summary>
    public int MaxInputTokens { get; set; } = 60_000;

    /// <summary>Rough characters-per-token ratio used for the estimate. Conservative for non-English text.</summary>
    public double CharactersPerToken { get; set; } = 3.0;

    public int EstimateTokens(int characters) => (int)Math.Ceiling(characters / CharactersPerToken);
}

public sealed class DocumentInteractionOptionsValidator : IValidateOptions<DocumentInteractionOptions>
{
    public ValidateOptionsResult Validate(string? name, DocumentInteractionOptions o)
    {
        var errors = new List<string>();
        if (o.MaxDocumentCharacters < 1 || o.MaxQuestionCharacters < 1 || o.MaxHistoryTurns < 0
            || o.MaxHistoryTurnCharacters < 1 || o.MaxHistoryCharacters < 0 || o.MaxComparisonDocumentCharacters < 1
            || o.MaxComparisonCombinedCharacters < 1 || o.MaxInputTokens < 1)
        {
            errors.Add("DocumentInteraction limits must be positive (history limits may be zero).");
        }

        if (o.MinComparisonDocuments < 2 || o.MaxComparisonDocuments < o.MinComparisonDocuments || o.MaxComparisonDocuments > 3)
        {
            errors.Add("DocumentInteraction comparison document counts must satisfy 2 <= Min <= Max <= 3.");
        }

        if (o.CharactersPerToken <= 0)
        {
            errors.Add("DocumentInteraction:CharactersPerToken must be greater than 0.");
        }

        return errors.Count == 0 ? ValidateOptionsResult.Success : ValidateOptionsResult.Fail(errors);
    }
}
