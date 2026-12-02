using System.Diagnostics;
using LetterLens.Api.Configuration;
using LetterLens.Api.Models;
using LetterLens.Api.Models.Requests;
using LetterLens.Api.Models.Responses;
using LetterLens.Api.Exceptions;
using LetterLens.Api.Prompts;
using LetterLens.Api.Services.Interfaces;
using Microsoft.Extensions.Options;

namespace LetterLens.Api.Services;

public sealed class DocumentAnalysisService(
    IDocumentTextExtractor extractor,
    ILanguageModelClient languageModel,
    ILogger<DocumentAnalysisService> logger,
    IOptions<DocumentProcessingOptions>? processingOptions = null) : IDocumentAnalysisService
{
    public async Task<AnalysisResult> AnalyzeAsync(AnalysisRequest request, CancellationToken cancellationToken)
    {
        var languageCode = AnalysisRequestValidator.Validate(request, processingOptions?.Value);
        SupportedLanguages.TryGetName(languageCode, out var languageName);
        var stopwatch = Stopwatch.StartNew();

        ExtractedDocument document;
        string sourceType;
        if (request.File is not null)
        {
            (document, sourceType) = await DocumentIngestion.ExtractFileAsync(request.File, extractor, cancellationToken);
        }
        else
        {
            sourceType = "Text";
            document = ExtractedDocument.FromText(request.Text!);
        }

        logger.LogInformation("Analysis started: source {SourceType}, method {Method}, {CharacterCount} characters, {PageCount} pages, output language {Language}",
            sourceType, document.Method, document.CharacterCount, document.PageCount, languageCode);

        var json = await languageModel.GetJsonCompletionAsync(
            DocumentAnalysisPrompt.BuildSystemPrompt(languageName),
            DocumentAnalysisPrompt.BuildUserPrompt(document.ToPromptText()),
            cancellationToken);

        var result = AnalysisResultParser.Parse(json, languageCode) with { DocumentText = document.ToPromptText() };
        if (request.File is not null)
        {
            result = result with { Extraction = ExtractionInfo.From(document) };
        }

        logger.LogInformation("Analysis completed in {ElapsedMs} ms", stopwatch.ElapsedMilliseconds);
        return result;
    }
}
