using System.Diagnostics;
using LetterLens.Api.Configuration;
using LetterLens.Api.Exceptions;
using LetterLens.Api.Models.Requests;
using LetterLens.Api.Models.Responses;
using LetterLens.Api.Prompts;
using LetterLens.Api.Services.Interfaces;
using Microsoft.Extensions.Options;

namespace LetterLens.Api.Services;

/// <summary>
/// MVP: all documents are compared in one model request. Oversized input is rejected during validation.
/// A hierarchical (per-document summary, then compare) strategy can later replace the single call behind this interface.
/// </summary>
public sealed class DocumentComparisonService(
    ILanguageModelClient languageModel,
    IOptions<DocumentInteractionOptions> options,
    ILogger<DocumentComparisonService> logger) : IDocumentComparisonService
{
    private const string DefaultDisclaimer =
        "This is an AI-generated comparison of the supplied texts and not legal, financial, medical or tax advice. Differences are observations, not confirmed changes. Verify important details with the sender or a qualified professional.";

    private static readonly string[] Categories =
        ["AddedInformation", "MissingInformation", "ChangedDate", "ChangedAmount", "ChangedName", "ChangedTerms", "Other"];

    public async Task<ComparisonResult> CompareAsync(CompareDocumentsRequest request, CancellationToken cancellationToken)
    {
        var (languageCode, languageName, documents) = Validate(request, options.Value);
        var stopwatch = Stopwatch.StartNew();

        // Document names and contents are never logged.
        logger.LogInformation("Comparison started: {DocumentCount} documents, {Characters} characters, output language {Language}",
            documents.Count, documents.Sum(d => d.Source.DocumentText!.Length), languageCode);

        var json = await languageModel.GetJsonCompletionAsync(
            DocumentComparisonPrompt.BuildSystemPrompt(languageName),
            DocumentComparisonPrompt.BuildUserPrompt(documents),
            cancellationToken);

        var result = Normalize(ModelJson.Deserialize<ComparisonResult>(json), documents.Select(d => d.Name).ToList(), languageCode);
        logger.LogInformation("Comparison completed in {ElapsedMs} ms", stopwatch.ElapsedMilliseconds);
        return result;
    }

    private static ComparisonResult Normalize(ComparisonResult raw, List<string> names, string languageCode)
    {
        if (string.IsNullOrWhiteSpace(raw.OverallSummary))
        {
            throw ModelJson.Invalid(null);
        }

        var differences = (raw.Differences ?? [])
            .Where(d => d is not null && !string.IsNullOrWhiteSpace(d.Description))
            .Select(d => d with
            {
                Category = Categories.FirstOrDefault(c => string.Equals(c, d.Category?.Trim(), StringComparison.OrdinalIgnoreCase)) ?? "Other",
                Basis = string.Equals(d.Basis?.Trim(), "Explicit", StringComparison.OrdinalIgnoreCase) ? "Explicit" : "Interpretative",
                DocumentsInvolved = d.DocumentsInvolved ?? [],
                PageNumbers = d.PageNumbers ?? [],
                Excerpts = d.Excerpts ?? [],
            }).ToList();

        return raw with
        {
            Similarities = (raw.Similarities ?? []).Where(s => s is not null && !string.IsNullOrWhiteSpace(s.Description))
                .Select(s => s with { Documents = s.Documents ?? [], Evidence = s.Evidence ?? [] }).ToList(),
            Differences = differences,
            PotentiallySignificantChanges = (raw.PotentiallySignificantChanges ?? []).Where(s => !string.IsNullOrWhiteSpace(s)).ToList(),
            Uncertainties = (raw.Uncertainties ?? []).Where(s => !string.IsNullOrWhiteSpace(s)).ToList(),
            DocumentNames = names,
            OutputLanguage = languageCode,
            Disclaimer = string.IsNullOrWhiteSpace(raw.Disclaimer) ? DefaultDisclaimer : raw.Disclaimer,
        };
    }

    internal static (string Code, string Name, List<(string Name, ComparisonDocument Source)> Documents) Validate(
        CompareDocumentsRequest? request, DocumentInteractionOptions limits)
    {
        if (request is null)
        {
            throw new DocumentProcessingException("INVALID_REQUEST", "A JSON request body is required.", StatusCodes.Status400BadRequest);
        }

        if (!SupportedLanguages.TryGetName(request.OutputLanguage, out var languageName))
        {
            throw new DocumentProcessingException("INVALID_OUTPUT_LANGUAGE",
                $"outputLanguage is required. Supported values: {string.Join(", ", SupportedLanguages.Codes)}.", StatusCodes.Status400BadRequest);
        }

        var count = request.Documents?.Count ?? 0;
        if (count < limits.MinComparisonDocuments || count > limits.MaxComparisonDocuments)
        {
            throw new DocumentProcessingException("INVALID_DOCUMENT_COUNT",
                $"Provide {limits.MinComparisonDocuments} to {limits.MaxComparisonDocuments} documents to compare (received {count}).", StatusCodes.Status400BadRequest);
        }

        var documents = new List<(string, ComparisonDocument)>();
        var combined = 0;
        for (var i = 0; i < count; i++)
        {
            var document = request.Documents![i];
            if (document is null || string.IsNullOrWhiteSpace(document.DocumentText))
            {
                throw new DocumentProcessingException("EMPTY_DOCUMENT", $"Document {i + 1} has no text.", StatusCodes.Status400BadRequest);
            }

            if (document.DocumentText.Length > limits.MaxComparisonDocumentCharacters)
            {
                throw new DocumentProcessingException("COMPARISON_DOCUMENT_TOO_LONG",
                    $"Document {i + 1} exceeds the maximum of {limits.MaxComparisonDocumentCharacters:N0} characters for comparison.", StatusCodes.Status413PayloadTooLarge);
            }

            combined += document.DocumentText.Length;
            documents.Add((PromptSanitizer.Label(document.DocumentName, $"Document {i + 1}"), document));
        }

        if (combined > limits.MaxComparisonCombinedCharacters || limits.EstimateTokens(combined) > limits.MaxInputTokens)
        {
            throw new DocumentProcessingException("COMPARISON_INPUT_TOO_LARGE",
                "The documents are too large to compare in a single request. Use fewer or shorter documents.", StatusCodes.Status413PayloadTooLarge);
        }

        return (request.OutputLanguage!.Trim().ToLowerInvariant(), languageName, documents);
    }
}
