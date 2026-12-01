using LetterLens.Api.Models.Requests;
using LetterLens.Api.Models.Responses;
using LetterLens.Api.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace LetterLens.Api.Controllers;

[ApiController]
[Route("api/analysis")]
public sealed class AnalysisController(IDocumentAnalysisService analysisService, ILogger<AnalysisController> logger) : ControllerBase
{
    private const long MaxRequestBytes = 11 * 1024 * 1024;

    /// <summary>Explains a PDF or pasted text in simple language.</summary>
    /// <remarks>
    /// Send multipart/form-data with <c>outputLanguage</c> (en, nl, de, fr, es, hi) and either <c>file</c> (PDF, max 10 MB) or <c>text</c> (max 90,000 characters).
    /// If both are sent, the file is used and the text is ignored.
    /// </remarks>
    [HttpPost]
    [Consumes("multipart/form-data")]
    [RequestSizeLimit(MaxRequestBytes)]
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
