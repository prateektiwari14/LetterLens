using System.Diagnostics;
using LetterLens.Api.Configuration;
using LetterLens.Api.Exceptions;
using LetterLens.Api.Models.Requests;
using LetterLens.Api.Models.Responses;
using LetterLens.Api.Prompts;
using LetterLens.Api.Services.Interfaces;
using Microsoft.Extensions.Options;

namespace LetterLens.Api.Services;

public sealed class DocumentQuestionAnsweringService(
    ILanguageModelClient languageModel,
    IOptions<DocumentInteractionOptions> options,
    ILogger<DocumentQuestionAnsweringService> logger) : IDocumentQuestionAnsweringService
{
    private const string DefaultDisclaimer =
        "This is an AI-generated explanation and not legal, financial, medical or tax advice. Verify important details with the sender or a qualified professional.";

    private sealed record RawAnswer(
        string? Answer,
        bool? SufficientInformation,
        List<EvidenceReference>? EvidenceReferences,
        List<string>? Uncertainties,
        string? Disclaimer);

    public async Task<AskQuestionResponse> AskAsync(AskQuestionRequest request, CancellationToken cancellationToken)
    {
        var limits = options.Value;
        var (languageCode, languageName, history) = Validate(request, limits);
        var stopwatch = Stopwatch.StartNew();

        // Document, question and history content are never logged.
        logger.LogInformation("Question started: {DocumentCharacters} document characters, {HistoryTurns} history turns, output language {Language}",
            request.DocumentText!.Length, history.Count, languageCode);

        var json = await languageModel.GetJsonCompletionAsync(
            DocumentQuestionPrompt.BuildSystemPrompt(languageName),
            DocumentQuestionPrompt.BuildUserPrompt(request.DocumentName ?? string.Empty, request.DocumentText, history, request.Question!),
            cancellationToken);

        var raw = ModelJson.Deserialize<RawAnswer>(json);
        if (string.IsNullOrWhiteSpace(raw.Answer))
        {
            throw ModelJson.Invalid(null);
        }

        logger.LogInformation("Question completed in {ElapsedMs} ms", stopwatch.ElapsedMilliseconds);
        return new AskQuestionResponse(
            raw.Answer,
            raw.SufficientInformation ?? false,
            (raw.EvidenceReferences ?? []).Where(e => e is not null && !string.IsNullOrWhiteSpace(e.Excerpt)).ToList(),
            (raw.Uncertainties ?? []).Where(u => !string.IsNullOrWhiteSpace(u)).ToList(),
            languageCode,
            string.IsNullOrWhiteSpace(raw.Disclaimer) ? DefaultDisclaimer : raw.Disclaimer);
    }

    internal static (string Code, string Name, List<ConversationTurn> History) Validate(AskQuestionRequest? request, DocumentInteractionOptions limits)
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

        if (string.IsNullOrWhiteSpace(request.DocumentText))
        {
            throw new DocumentProcessingException("EMPTY_DOCUMENT", "documentText is required.", StatusCodes.Status400BadRequest);
        }

        if (request.DocumentText.Length > limits.MaxDocumentCharacters)
        {
            throw new DocumentProcessingException("TEXT_TOO_LONG",
                $"The document text exceeds the maximum of {limits.MaxDocumentCharacters:N0} characters.", StatusCodes.Status413PayloadTooLarge);
        }

        if (string.IsNullOrWhiteSpace(request.Question))
        {
            throw new DocumentProcessingException("EMPTY_QUESTION", "question is required.", StatusCodes.Status400BadRequest);
        }

        if (request.Question.Length > limits.MaxQuestionCharacters)
        {
            throw new DocumentProcessingException("QUESTION_TOO_LONG",
                $"The question exceeds the maximum of {limits.MaxQuestionCharacters:N0} characters.", StatusCodes.Status413PayloadTooLarge);
        }

        var history = new List<ConversationTurn>();
        foreach (var turn in request.ConversationHistory ?? [])
        {
            var role = turn?.Role?.Trim().ToLowerInvariant();
            if (turn is null || role is not ("user" or "assistant") || string.IsNullOrWhiteSpace(turn.Content))
            {
                throw new DocumentProcessingException("INVALID_CONVERSATION_HISTORY",
                    "Each conversation turn needs a role of 'user' or 'assistant' and non-empty content.", StatusCodes.Status400BadRequest);
            }

            if (turn.Content.Length > limits.MaxHistoryTurnCharacters)
            {
                throw new DocumentProcessingException("HISTORY_TURN_TOO_LONG",
                    $"A conversation turn exceeds the maximum of {limits.MaxHistoryTurnCharacters:N0} characters.", StatusCodes.Status413PayloadTooLarge);
            }

            history.Add(new ConversationTurn(role, turn.Content));
        }

        // Keep the most recent context within the configured limits; older turns are dropped.
        if (history.Count > limits.MaxHistoryTurns)
        {
            history = history.Skip(history.Count - limits.MaxHistoryTurns).ToList();
        }

        while (history.Count > 0 && history.Sum(t => t.Content!.Length) > limits.MaxHistoryCharacters)
        {
            history.RemoveAt(0);
        }

        var totalCharacters = request.DocumentText.Length + request.Question.Length + history.Sum(t => t.Content!.Length);
        if (limits.EstimateTokens(totalCharacters) > limits.MaxInputTokens)
        {
            throw new DocumentProcessingException("INPUT_TOO_LARGE",
                "The document and conversation are too large for a single request. Ask about a shorter document.", StatusCodes.Status413PayloadTooLarge);
        }

        return (request.OutputLanguage!.Trim().ToLowerInvariant(), languageName, history);
    }
}
