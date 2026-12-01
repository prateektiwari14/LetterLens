using System.Diagnostics;
using LetterLens.Api.Models;
using LetterLens.Api.Models.Requests;
using LetterLens.Api.Models.Responses;
using LetterLens.Api.Exceptions;
using LetterLens.Api.Prompts;
using LetterLens.Api.Services.Interfaces;

namespace LetterLens.Api.Services;

public sealed class DocumentAnalysisService(
    IDocumentTextExtractor extractor,
    ILanguageModelClient languageModel,
    ILogger<DocumentAnalysisService> logger) : IDocumentAnalysisService
{
    public async Task<AnalysisResult> AnalyzeAsync(AnalysisRequest request, CancellationToken cancellationToken)
    {
        var languageCode = AnalysisRequestValidator.Validate(request);
        SupportedLanguages.TryGetName(languageCode, out var languageName);
        var stopwatch = Stopwatch.StartNew();

        ExtractedDocument document;
        string sourceType;
        if (request.File is not null)
        {
            sourceType = "PDF";
            await using var stream = request.File.OpenReadStream();
            document = extractor.ExtractFromPdf(stream);

            if (document.CharacterCount > AnalysisRequestValidator.MaxTextCharacters)
            {
                throw new DocumentProcessingException("DOCUMENT_TOO_LONG",
                    $"The PDF text exceeds the maximum of {AnalysisRequestValidator.MaxTextCharacters:N0} characters.", StatusCodes.Status422UnprocessableEntity);
            }
        }
        else
        {
            sourceType = "Text";
            document = ExtractedDocument.FromText(request.Text!);
        }

        logger.LogInformation("Analysis started: source {SourceType}, {CharacterCount} characters, {PageCount} pages, output language {Language}",
            sourceType, document.CharacterCount, document.PageCount, languageCode);

        var json = await languageModel.GetJsonCompletionAsync(
            DocumentAnalysisPrompt.BuildSystemPrompt(languageName),
            DocumentAnalysisPrompt.BuildUserPrompt(document.ToPromptText()),
            cancellationToken);

        var result = AnalysisResultParser.Parse(json, languageCode);
        logger.LogInformation("Analysis completed in {ElapsedMs} ms", stopwatch.ElapsedMilliseconds);
        return result;
    }
}
