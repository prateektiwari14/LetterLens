using LetterLens.Api.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace LetterLens.Api.Controllers;

[ApiController]
[Route("api/health")]
public sealed class HealthController(ILanguageModelClient languageModel) : ControllerBase
{
    /// <summary>Application liveness.</summary>
    [HttpGet]
    public IActionResult Get() => Ok(new { status = "Healthy" });

    /// <summary>Checks whether the configured Azure AI endpoint is reachable. Does not validate credentials or expose configuration.</summary>
    [HttpGet("ai")]
    public async Task<IActionResult> GetAi(CancellationToken cancellationToken)
    {
        var reachable = await languageModel.IsReachableAsync(cancellationToken);
        var body = new { status = reachable ? "Healthy" : "Unhealthy" };
        return reachable ? Ok(body) : StatusCode(StatusCodes.Status503ServiceUnavailable, body);
    }
}
