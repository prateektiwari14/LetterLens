using System.Diagnostics;
using System.Net;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using LetterLens.Api.Configuration;
using LetterLens.Api.Exceptions;
using LetterLens.Api.Services.Interfaces;
using Microsoft.Extensions.Options;

namespace LetterLens.Api.Services;

public sealed class AzureFoundryClient(HttpClient httpClient, IOptions<AzureAIOptions> options, ILogger<AzureFoundryClient> logger)
    : ILanguageModelClient
{
    private static readonly TimeSpan MaxRetryDelay = TimeSpan.FromSeconds(10);
    private readonly AzureAIOptions _options = options.Value;

    public async Task<string> GetJsonCompletionAsync(string systemPrompt, string userPrompt, CancellationToken cancellationToken)
    {
        var payload = new Dictionary<string, object>
        {
            ["model"] = _options.DeploymentName,
            ["messages"] = new object[]
            {
                new { role = "system", content = systemPrompt },
                new { role = "user", content = userPrompt },
            },
            ["max_completion_tokens"] = _options.MaxOutputTokens,
            ["response_format"] = new { type = "json_object" },
            ["stream"] = false,
        };

        if (_options.Temperature is { } temperature)
        {
            payload["temperature"] = temperature;
        }

        var body = JsonSerializer.Serialize(payload);

        var uri = BuildChatCompletionsUri();
        var stopwatch = Stopwatch.StartNew();

        for (var attempt = 0; ; attempt++)
        {
            var canRetry = attempt < _options.MaxRetries;
            using var request = new HttpRequestMessage(HttpMethod.Post, uri)
            {
                Content = new StringContent(body, Encoding.UTF8, "application/json"),
            };
            ApplyAuthentication(request);

            HttpResponseMessage response;
            try
            {
                response = await httpClient.SendAsync(request, cancellationToken);
            }
            catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
            {
                logger.LogWarning("AI request timed out for deployment {Deployment} after {ElapsedMs} ms", _options.DeploymentName, stopwatch.ElapsedMilliseconds);
                throw new DocumentProcessingException("AI_TIMEOUT", "The AI service did not respond in time.", StatusCodes.Status504GatewayTimeout);
            }
            catch (HttpRequestException ex)
            {
                logger.LogWarning("AI request failed to connect for deployment {Deployment}: {ExceptionType}", _options.DeploymentName, ex.GetType().Name);
                if (canRetry)
                {
                    await Task.Delay(GetDelay(null, attempt), cancellationToken);
                    continue;
                }

                throw new DocumentProcessingException("AI_UNAVAILABLE", "The AI service is unavailable.", StatusCodes.Status503ServiceUnavailable, ex);
            }

            using (response)
            {
                var status = (int)response.StatusCode;
                logger.LogInformation("AI response status {StatusCode} for deployment {Deployment} (attempt {Attempt}, {ElapsedMs} ms)",
                    status, _options.DeploymentName, attempt + 1, stopwatch.ElapsedMilliseconds);

                if (response.IsSuccessStatusCode)
                {
                    return await ReadContentAsync(response, cancellationToken);
                }

                if ((response.StatusCode == HttpStatusCode.TooManyRequests || status >= 500) && canRetry)
                {
                    await Task.Delay(GetDelay(response.Headers.RetryAfter, attempt), cancellationToken);
                    continue;
                }

                throw response.StatusCode switch
                {
                    HttpStatusCode.Unauthorized or HttpStatusCode.Forbidden => new DocumentProcessingException(
                        "AI_AUTHENTICATION_FAILED", "The AI service rejected the configured credentials.", StatusCodes.Status503ServiceUnavailable),
                    HttpStatusCode.TooManyRequests => new DocumentProcessingException(
                        "AI_RATE_LIMITED", "The AI service is rate limiting requests. Please try again shortly.", StatusCodes.Status429TooManyRequests),
                    _ when status >= 500 => new DocumentProcessingException(
                        "AI_UNAVAILABLE", "The AI service is unavailable.", StatusCodes.Status503ServiceUnavailable),
                    _ => new DocumentProcessingException(
                        "AI_REQUEST_REJECTED", "The AI service rejected the request.", StatusCodes.Status502BadGateway),
                };
            }
        }
    }

    public async Task<bool> IsReachableAsync(CancellationToken cancellationToken)
    {
        try
        {
            using var request = new HttpRequestMessage(HttpMethod.Get, BaseUri());
            using var response = await httpClient.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, cancellationToken);
            return true;
        }
        catch (Exception ex) when (ex is HttpRequestException or OperationCanceledException && !cancellationToken.IsCancellationRequested)
        {
            return false;
        }
    }

    /// <summary>Isolated so Microsoft Entra ID (bearer token) authentication can replace the API key later.</summary>
    private void ApplyAuthentication(HttpRequestMessage request) => request.Headers.Add("api-key", _options.ApiKey);

    private Uri BaseUri() => new(_options.Endpoint.TrimEnd('/') + "/", UriKind.Absolute);

    internal Uri BuildChatCompletionsUri()
    {
        var baseUri = _options.Endpoint.TrimEnd('/');
        return string.IsNullOrWhiteSpace(_options.ApiVersion)
            ? new Uri($"{baseUri}/openai/v1/chat/completions")
            : new Uri($"{baseUri}/openai/deployments/{Uri.EscapeDataString(_options.DeploymentName)}/chat/completions?api-version={Uri.EscapeDataString(_options.ApiVersion)}");
    }

    private TimeSpan GetDelay(RetryConditionHeaderValue? retryAfter, int attempt)
    {
        TimeSpan delay;
        if (retryAfter?.Delta is { } delta)
        {
            delay = delta;
        }
        else if (retryAfter?.Date is { } date)
        {
            delay = date - DateTimeOffset.UtcNow;
        }
        else
        {
            delay = TimeSpan.FromMilliseconds(_options.RetryBaseDelayMs * Math.Pow(2, attempt));
        }

        return delay < TimeSpan.Zero ? TimeSpan.Zero : delay > MaxRetryDelay ? MaxRetryDelay : delay;
    }

    private static async Task<string> ReadContentAsync(HttpResponseMessage response, CancellationToken cancellationToken)
    {
        try
        {
            await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
            using var json = await JsonDocument.ParseAsync(stream, cancellationToken: cancellationToken);
            var choice = json.RootElement.GetProperty("choices")[0];

            if (choice.TryGetProperty("finish_reason", out var finish) && finish.ValueKind == JsonValueKind.String
                && finish.GetString() is "length" or "content_filter")
            {
                throw Invalid(null);
            }

            var content = choice.GetProperty("message").GetProperty("content").GetString();
            return string.IsNullOrWhiteSpace(content) ? throw Invalid(null) : content;
        }
        catch (Exception ex) when (ex is JsonException or KeyNotFoundException or InvalidOperationException or IndexOutOfRangeException or ArgumentOutOfRangeException)
        {
            throw Invalid(ex);
        }

        static DocumentProcessingException Invalid(Exception? inner) =>
            new("AI_INVALID_RESPONSE", "The AI service returned an invalid or incomplete response.", StatusCodes.Status502BadGateway, inner);
    }
}
