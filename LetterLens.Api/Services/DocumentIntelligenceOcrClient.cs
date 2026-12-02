using System.Net;
using System.Text.Json;
using LetterLens.Api.Configuration;
using LetterLens.Api.Exceptions;
using LetterLens.Api.Services.Interfaces;
using Microsoft.Extensions.Options;

namespace LetterLens.Api.Services;

/// <summary>Azure AI Document Intelligence REST client (Read model). Never logs document content or credentials.</summary>
public sealed class DocumentIntelligenceOcrClient(
    HttpClient http,
    IOptions<DocumentIntelligenceOptions> options,
    ILogger<DocumentIntelligenceOcrClient> logger) : IOcrClient
{
    public async Task<IReadOnlyList<OcrPage>> ReadAsync(
        byte[] content, string contentType, IReadOnlyCollection<int>? pages, CancellationToken cancellationToken)
    {
        var o = options.Value;
        if (!o.IsConfigured)
        {
            throw new DocumentProcessingException("OCR_NOT_CONFIGURED",
                "Scanned documents and images cannot be processed because text recognition is not configured on this server.",
                StatusCodes.Status503ServiceUnavailable);
        }

        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeout.CancelAfter(TimeSpan.FromSeconds(o.TimeoutSeconds));

        try
        {
            return await RunAsync(o, content, contentType, pages, timeout.Token);
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            logger.LogWarning("OCR timed out after {TimeoutSeconds}s", o.TimeoutSeconds);
            throw new DocumentProcessingException("OCR_TIMEOUT", "Text recognition took too long. Please try again.",
                StatusCodes.Status504GatewayTimeout);
        }
        catch (HttpRequestException ex)
        {
            logger.LogWarning("OCR request failed ({ExceptionType})", ex.GetType().Name);
            throw new DocumentProcessingException("OCR_UNAVAILABLE", "The text recognition service is currently unavailable.",
                StatusCodes.Status503ServiceUnavailable, ex);
        }
        catch (Exception ex) when (ex is JsonException or KeyNotFoundException or InvalidOperationException or FormatException)
        {
            logger.LogWarning("OCR response could not be parsed ({ExceptionType})", ex.GetType().Name);
            throw new DocumentProcessingException("OCR_INVALID_RESPONSE", "The text recognition service returned an invalid response.",
                StatusCodes.Status502BadGateway, ex);
        }
    }

    private async Task<IReadOnlyList<OcrPage>> RunAsync(
        DocumentIntelligenceOptions o, byte[] content, string contentType, IReadOnlyCollection<int>? pages, CancellationToken ct)
    {
        var endpoint = new Uri(o.Endpoint.TrimEnd('/') + "/");
        var url = $"{endpoint}documentintelligence/documentModels/{Uri.EscapeDataString(o.ModelId)}:analyze?api-version={Uri.EscapeDataString(o.ApiVersion)}";
        if (pages is { Count: > 0 })
        {
            url += "&pages=" + string.Join(',', pages.Order());
        }

        using var submit = new HttpRequestMessage(HttpMethod.Post, url) { Content = new ByteArrayContent(content) };
        submit.Content.Headers.ContentType = new System.Net.Http.Headers.MediaTypeHeaderValue(contentType);
        submit.Headers.Add("Ocp-Apim-Subscription-Key", o.ApiKey);

        using var response = await http.SendAsync(submit, ct);
        if (response.StatusCode != HttpStatusCode.Accepted)
        {
            throw MapFailure(response.StatusCode);
        }

        if (!response.Headers.TryGetValues("Operation-Location", out var values)
            || !Uri.TryCreate(values.FirstOrDefault(), UriKind.Absolute, out var location)
            || !string.Equals(location.Host, endpoint.Host, StringComparison.OrdinalIgnoreCase)
            || location.Scheme != endpoint.Scheme)
        {
            throw new DocumentProcessingException("OCR_INVALID_RESPONSE", "The text recognition service returned an invalid response.",
                StatusCodes.Status502BadGateway);
        }

        while (true)
        {
            await Task.Delay(o.PollIntervalMs, ct);

            using var poll = new HttpRequestMessage(HttpMethod.Get, location);
            poll.Headers.Add("Ocp-Apim-Subscription-Key", o.ApiKey);
            using var pollResponse = await http.SendAsync(poll, ct);
            if (!pollResponse.IsSuccessStatusCode)
            {
                throw MapFailure(pollResponse.StatusCode);
            }

            await using var body = await pollResponse.Content.ReadAsStreamAsync(ct);
            using var json = await JsonDocument.ParseAsync(body, cancellationToken: ct);
            var root = json.RootElement;

            switch (root.GetProperty("status").GetString())
            {
                case "succeeded":
                    return ParsePages(root.GetProperty("analyzeResult"));
                case "failed":
                    throw new DocumentProcessingException("UNREADABLE_DOCUMENT",
                        "The document could not be read by the text recognition service.", StatusCodes.Status422UnprocessableEntity);
            }
        }
    }

    internal static IReadOnlyList<OcrPage> ParsePages(JsonElement analyzeResult)
    {
        var result = new List<OcrPage>();
        if (!analyzeResult.TryGetProperty("pages", out var pages))
        {
            return result;
        }

        foreach (var page in pages.EnumerateArray())
        {
            var number = page.GetProperty("pageNumber").GetInt32();

            var confidences = new List<double>();
            var words = new List<string>();
            if (page.TryGetProperty("words", out var wordArray))
            {
                foreach (var word in wordArray.EnumerateArray())
                {
                    words.Add(word.GetProperty("content").GetString() ?? string.Empty);
                    if (word.TryGetProperty("confidence", out var c) && c.ValueKind == JsonValueKind.Number)
                    {
                        confidences.Add(c.GetDouble());
                    }
                }
            }

            string text;
            if (page.TryGetProperty("lines", out var lineArray))
            {
                text = string.Join('\n', lineArray.EnumerateArray().Select(l => l.GetProperty("content").GetString() ?? string.Empty));
            }
            else
            {
                text = string.Join(' ', words);
            }

            result.Add(new OcrPage(number, text, confidences));
        }

        return result.OrderBy(p => p.PageNumber).ToList();
    }

    private DocumentProcessingException MapFailure(HttpStatusCode status)
    {
        logger.LogWarning("OCR service returned HTTP {StatusCode}", (int)status);
        return status switch
        {
            HttpStatusCode.BadRequest or HttpStatusCode.RequestEntityTooLarge or HttpStatusCode.UnsupportedMediaType =>
                new DocumentProcessingException("UNREADABLE_DOCUMENT", "The document could not be read by the text recognition service.",
                    StatusCodes.Status422UnprocessableEntity),
            HttpStatusCode.TooManyRequests =>
                new DocumentProcessingException("OCR_RATE_LIMITED", "The text recognition service is busy. Please try again shortly.",
                    StatusCodes.Status429TooManyRequests),
            _ =>
                new DocumentProcessingException("OCR_UNAVAILABLE", "The text recognition service is currently unavailable.",
                    StatusCodes.Status503ServiceUnavailable),
        };
    }
}
