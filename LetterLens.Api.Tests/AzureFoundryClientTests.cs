using System.Net;
using System.Text;
using System.Text.Json;
using LetterLens.Api.Configuration;
using LetterLens.Api.Exceptions;
using LetterLens.Api.Services;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace LetterLens.Api.Tests;

public class AzureFoundryClientTests
{
    private sealed class StubHandler(Func<HttpRequestMessage, HttpResponseMessage> respond) : HttpMessageHandler
    {
        public List<(HttpRequestMessage Request, string Body)> Requests { get; } = [];

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Requests.Add((request, request.Content is null ? "" : await request.Content.ReadAsStringAsync(cancellationToken)));
            return respond(request);
        }
    }

    private static AzureFoundryClient Create(StubHandler handler, string? apiVersion = null) =>
        new(new HttpClient(handler),
            Options.Create(new AzureAIOptions
            {
                Endpoint = "https://example.openai.azure.com/",
                DeploymentName = "gpt41mini",
                ApiKey = "test-key",
                ApiVersion = apiVersion,
                MaxRetries = 2,
                RetryBaseDelayMs = 1,
            }),
            NullLogger<AzureFoundryClient>.Instance);

    private static HttpResponseMessage Ok(string content, string finish = "stop") => new(HttpStatusCode.OK)
    {
        Content = new StringContent(JsonSerializer.Serialize(new { choices = new[] { new { finish_reason = finish, message = new { role = "assistant", content } } } }),
            Encoding.UTF8, "application/json"),
    };

    [Fact]
    public async Task BuildsV1Request_AndParsesResponse()
    {
        var handler = new StubHandler(_ => Ok("{\"a\":1}"));
        var result = await Create(handler).GetJsonCompletionAsync("sys", "user", CancellationToken.None);

        Assert.Equal("{\"a\":1}", result);
        var (request, body) = Assert.Single(handler.Requests);
        Assert.Equal("https://example.openai.azure.com/openai/v1/chat/completions", request.RequestUri!.ToString());
        Assert.Equal("test-key", request.Headers.GetValues("api-key").Single());
        using var json = JsonDocument.Parse(body);
        Assert.Equal("gpt41mini", json.RootElement.GetProperty("model").GetString());
        Assert.Equal("json_object", json.RootElement.GetProperty("response_format").GetProperty("type").GetString());
        Assert.Equal("system", json.RootElement.GetProperty("messages")[0].GetProperty("role").GetString());
    }

    [Fact]
    public async Task WithApiVersion_UsesDeploymentUrl()
    {
        var handler = new StubHandler(_ => Ok("{}"));
        await Create(handler, "2024-10-21").GetJsonCompletionAsync("s", "u", CancellationToken.None);
        Assert.Equal("https://example.openai.azure.com/openai/deployments/gpt41mini/chat/completions?api-version=2024-10-21",
            handler.Requests[0].Request.RequestUri!.ToString());
    }

    [Fact]
    public async Task Retries_Transient429ThenSucceeds()
    {
        var calls = 0;
        var handler = new StubHandler(_ => ++calls < 3 ? new HttpResponseMessage(HttpStatusCode.TooManyRequests) : Ok("{}"));
        await Create(handler).GetJsonCompletionAsync("s", "u", CancellationToken.None);
        Assert.Equal(3, handler.Requests.Count);
    }

    [Fact]
    public async Task PersistentRateLimit_Throws429_AfterBoundedRetries()
    {
        var handler = new StubHandler(_ => new HttpResponseMessage(HttpStatusCode.TooManyRequests));
        var ex = await Assert.ThrowsAsync<DocumentProcessingException>(() => Create(handler).GetJsonCompletionAsync("s", "u", CancellationToken.None));
        Assert.Equal(429, ex.StatusCode);
        Assert.Equal(3, handler.Requests.Count);
    }

    [Theory]
    [InlineData(HttpStatusCode.Unauthorized, 503, "AI_AUTHENTICATION_FAILED", 1)]
    [InlineData(HttpStatusCode.Forbidden, 503, "AI_AUTHENTICATION_FAILED", 1)]
    [InlineData(HttpStatusCode.BadGateway, 503, "AI_UNAVAILABLE", 3)]
    [InlineData(HttpStatusCode.BadRequest, 502, "AI_REQUEST_REJECTED", 1)]
    public async Task ErrorStatuses_AreMapped(HttpStatusCode upstream, int status, string code, int expectedCalls)
    {
        var handler = new StubHandler(_ => new HttpResponseMessage(upstream));
        var ex = await Assert.ThrowsAsync<DocumentProcessingException>(() => Create(handler).GetJsonCompletionAsync("s", "u", CancellationToken.None));
        Assert.Equal(status, ex.StatusCode);
        Assert.Equal(code, ex.Code);
        Assert.Equal(expectedCalls, handler.Requests.Count);
    }

    [Theory]
    [InlineData("not json")]
    [InlineData("{\"choices\":[]}")]
    [InlineData("{\"choices\":[{\"message\":{\"content\":null}}]}")]
    public async Task MalformedEnvelope_Throws502(string payload)
    {
        var handler = new StubHandler(_ => new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent(payload) });
        var ex = await Assert.ThrowsAsync<DocumentProcessingException>(() => Create(handler).GetJsonCompletionAsync("s", "u", CancellationToken.None));
        Assert.Equal("AI_INVALID_RESPONSE", ex.Code);
    }

    [Fact]
    public async Task TruncatedOutput_Throws502()
    {
        var handler = new StubHandler(_ => Ok("{\"partial", "length"));
        var ex = await Assert.ThrowsAsync<DocumentProcessingException>(() => Create(handler).GetJsonCompletionAsync("s", "u", CancellationToken.None));
        Assert.Equal(502, ex.StatusCode);
    }

    [Fact]
    public async Task Timeout_Throws504()
    {
        var handler = new StubHandler(_ => throw new TaskCanceledException("timeout"));
        var ex = await Assert.ThrowsAsync<DocumentProcessingException>(() => Create(handler).GetJsonCompletionAsync("s", "u", CancellationToken.None));
        Assert.Equal(504, ex.StatusCode);
    }
}
