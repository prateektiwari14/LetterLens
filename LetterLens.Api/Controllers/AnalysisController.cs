using LetterLens.Api.Models.Requests;
using LetterLens.Api.Models.Responses;
using LetterLens.Api.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace LetterLens.Api.Controllers;

[ApiController]
[Route("api/analysis")]
public sealed class AnalysisController(IDocumentAnalysisService analysisService, ILogger<AnalysisController> logger) : ControllerBase
{
    /// <summary>    /// <summary>Explains a PDF, image or pasted text in simple language.</summary>
    /// <remarks>
    /// Send multipart/form-data with <c>outputLanguage</c> (en, nl, de, fr, es, hi) and either <c>file</c> (PDF, JPG, JPEG, PNG, TIF, TIFF; size and page limits are configurable) or <c>text</c> (max 90,000 characters).
    /// Scanned PDF pages and images are read with Azure AI Document Intelligence OCR. If both file and text are sent, the file is used and the text is ignored.
    /// Document content is sent to Azure AI Document Intelligence (OCR, when needed) and Azure AI Foundry (analysis). Nothing is stored.
    /// </remarks>
    [HttpPost]
    [Consumes("multipart/form-data")]
    [ProducesResponseType<AnalysisResult>(StatusCodes.Status200OK)]
    [ProducesResponseType<ApiErrorResponse>(StatusCodes.Status400BadRequest)]
    [ProducesResponseType<ApiErrorResponse>(StatusCodes.Status413PayloadTooLarge)]
    [ProducesResponseType<ApiErrorResponse>(StatusCodes.Status415UnsupportedMediaType)]
    [ProducesResponseType<ApiErrorResponse>(StatusCodes.Status422UnprocessableEntity)]
    [ProducesResponseType<ApiErrorResponse>(StatusCodes.Status429TooManyRequests)]
    [ProducesResponseType<ApiErrorResponse>(StatusCodes.Status502BadGateway)]
    [ProducesResponseType<ApiErrorResponse>(StatusCodes.Status503ServiceUnavailable)]
    [ProducesResponseType<ApiErrorResponse>(StatusCodes.Status504GatewayTimeout)]
    public async Task<ActionResult<AnalysisResult>> Analyze([FromForm] AnalysisRequest request, CancellationToken cancellationToken)
    {
        logger.LogInformation("Analysis request received (trace {TraceId})", HttpContext.TraceIdentifier);
        return Ok(await analysisService.AnalyzeAsync(request, cancellationToken));
    }
}
