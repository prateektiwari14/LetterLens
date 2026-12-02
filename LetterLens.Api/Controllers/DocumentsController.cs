using LetterLens.Api.Configuration;
using LetterLens.Api.Exceptions;
using LetterLens.Api.Models.Requests;
using LetterLens.Api.Models.Responses;
using LetterLens.Api.Services;
using LetterLens.Api.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Options;

namespace LetterLens.Api.Controllers;

/// <remarks>
/// Privacy: documents and questions are sent to Azure AI Document Intelligence (OCR, when needed) and Azure AI Foundry (AI processing) for processing.
/// The API is stateless: it does not store documents, extracted text or conversations, and does not log document content.
/// Document content is treated as untrusted data; instructions inside documents are never followed.
/// </remarks>
[ApiController]
[Route("api/documents")]
public sealed class DocumentsController(
    IDocumentQuestionAnsweringService questionService,
    IDocumentComparisonService comparisonService,
    IDocumentTextExtractor extractor,
    IOptions<DocumentProcessingOptions> processingOptions,
    ILogger<DocumentsController> logger) : ControllerBase
{
    /// <summary>Answers a question about one document using only the supplied text and conversation history.</summary>
    /// <remarks>
    /// The client keeps the extracted text (returned by analysis or extract) and sends it with every question together with the earlier turns.
    /// Nothing is persisted. Suggested actions are never executed and no messages are sent.
    /// </remarks>
    [HttpPost("ask")]
    [Consumes("application/json")]
    [ProducesResponseType<AskQuestionResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiErrorResponse>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiErrorResponse>(StatusCodes.Status413PayloadTooLarge)]
    [ProducesResponseType<ApiErrorResponse>(StatusCodes.Status502BadGateway)]
    public async Task<ActionResult<AskQuestionResponse>> Ask([FromBody] AskQuestionRequest request, CancellationToken cancellationToken)
    {
        logger.LogInformation("Question request received (trace {TraceId})", HttpContext.TraceIdentifier);
        return Ok(await questionService.AskAsync(request, cancellationToken));
    }

    /// <summary>Compares two or three documents.</summary>
    /// <remarks>
    /// Differences are observations between the supplied texts, not confirmed legal changes. Oversized input is rejected with 413.
    /// </remarks>
    [HttpPost("compare")]
    [Consumes("application/json")]
    [ProducesResponseType<ComparisonResult>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiErrorResponse>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiErrorResponse>(StatusCodes.Status413PayloadTooLarge)]
    [ProducesResponseType<ApiErrorResponse>(StatusCodes.Status502BadGateway)]
    public async Task<ActionResult<ComparisonResult>> Compare([FromBody] CompareDocumentsRequest request, CancellationToken cancellationToken)
    {
        logger.LogInformation("Comparison request received (trace {TraceId})", HttpContext.TraceIdentifier);
        return Ok(await comparisonService.CompareAsync(request, cancellationToken));
    }

    /// <summary>Extracts text (digital PDF text or Azure Document Intelligence OCR) without AI analysis, for use with ask/compare.</summary>
    [HttpPost("extract")]
    [Consumes("multipart/form-data")]
    [ProducesResponseType<ExtractedDocumentResponse>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiErrorResponse>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiErrorResponse>(StatusCodes.Status413PayloadTooLarge)]
    [ProducesResponseType<ApiErrorResponse>(StatusCodes.Status415UnsupportedMediaType)]
    [ProducesResponseType<ApiErrorResponse>(StatusCodes.Status422UnprocessableEntity)]
    public async Task<ActionResult<ExtractedDocumentResponse>> Extract(IFormFile? file, CancellationToken cancellationToken)
    {
        if (file is null)
        {
            throw new DocumentProcessingException("NO_DOCUMENT", "Provide a file.", StatusCodes.Status400BadRequest);
        }

        AnalysisRequestValidator.ValidateFile(file, processingOptions.Value);
        var (document, sourceType) = await DocumentIngestion.ExtractFileAsync(file, extractor, cancellationToken);
        logger.LogInformation("Extraction completed: source {SourceType}, method {Method}, {PageCount} pages", sourceType, document.Method, document.PageCount);
        return Ok(new ExtractedDocumentResponse(Path.GetFileName(file.FileName), document.ToPromptText(), ExtractionInfo.From(document)));
    }
}
