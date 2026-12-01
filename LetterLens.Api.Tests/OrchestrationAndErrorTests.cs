using System.Text.Json;
using LetterLens.Api.Exceptions;
using LetterLens.Api.Middleware;
using LetterLens.Api.Models;
using LetterLens.Api.Models.Requests;
using LetterLens.Api.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging.Abstractions;

namespace LetterLens.Api.Tests;

public class OrchestrationAndErrorTests
{
    [Fact]
    public async Task Text_IsSentToModel_WithoutExtractor()
    {
        var model = new FakeLanguageModel(TestHelpers.ValidJson());
        var service = new DocumentAnalysisService(new FakeExtractor(null!), model, NullLogger<DocumentAnalysisService>.Instance);

        var result = await service.AnalyzeAsync(new AnalysisRequest { Text = "Betaal voor 1 maart", OutputLanguage = "nl" }, CancellationToken.None);

        Assert.Equal("nl", result.OutputLanguage);
        Assert.Contains("Betaal voor 1 maart", model.LastUserPrompt);
        Assert.Contains("Dutch", model.LastSystemPrompt);
    }

    [Fact]
    public async Task Pdf_UsesExtractorAndPageMarkers()
    {
        var doc = new ExtractedDocument([new PageText(1, "page one"), new PageText(2, "page two")], true);
        var model = new FakeLanguageModel(TestHelpers.ValidJson());
        var service = new DocumentAnalysisService(new FakeExtractor(doc), model, NullLogger<DocumentAnalysisService>.Instance);
        var file = TestHelpers.PdfFile([1, 2, 3]);

        await service.AnalyzeAsync(new AnalysisRequest { File = file, Text = "ignored text", OutputLanguage = "en" }, CancellationToken.None);

        Assert.Contains("[Page 2]", model.LastUserPrompt);
        Assert.DoesNotContain("ignored text", model.LastUserPrompt);
    }

    [Fact]
    public async Task PdfTextTooLong_Throws422_BeforeCallingModel()
    {
        var doc = new ExtractedDocument([new PageText(1, new string('a', 90_001))], true);
        var model = new FakeLanguageModel(TestHelpers.ValidJson());
        var service = new DocumentAnalysisService(new FakeExtractor(doc), model, NullLogger<DocumentAnalysisService>.Instance);

        var ex = await Assert.ThrowsAsync<DocumentProcessingException>(() =>
            service.AnalyzeAsync(new AnalysisRequest { File = TestHelpers.PdfFile([1]), OutputLanguage = "en" }, CancellationToken.None));

        Assert.Equal(422, ex.StatusCode);
        Assert.Equal(0, model.Calls);
    }

    [Fact]
    public async Task InvalidModelOutput_Throws502()
    {
        var service = new DocumentAnalysisService(new FakeExtractor(null!), new FakeLanguageModel("garbage"), NullLogger<DocumentAnalysisService>.Instance);
        var ex = await Assert.ThrowsAsync<DocumentProcessingException>(() =>
            service.AnalyzeAsync(new AnalysisRequest { Text = "x", OutputLanguage = "en" }, CancellationToken.None));
        Assert.Equal(502, ex.StatusCode);
    }

    [Theory]
    [InlineData(typeof(DocumentProcessingException), 429, "AI_RATE_LIMITED")]
    [InlineData(typeof(InvalidOperationException), 500, "INTERNAL_ERROR")]
    [InlineData(typeof(InvalidDataException), 400, "INVALID_REQUEST")]
    public async Task Middleware_MapsExceptionsToConsistentErrors(Type type, int status, string code)
    {
        Exception thrown = type == typeof(DocumentProcessingException)
            ? new DocumentProcessingException("AI_RATE_LIMITED", "slow down", 429)
            : (Exception)Activator.CreateInstance(type, "secret internal detail")!;
        var middleware = new ExceptionHandlingMiddleware(_ => throw thrown, NullLogger<ExceptionHandlingMiddleware>.Instance);
        var context = new DefaultHttpContext();
        context.Response.Body = new MemoryStream();

        await middleware.InvokeAsync(context);

        Assert.Equal(status, context.Response.StatusCode);
        context.Response.Body.Position = 0;
        var body = await new StreamReader(context.Response.Body).ReadToEndAsync();
        Assert.DoesNotContain("secret internal detail", body);
        using var json = JsonDocument.Parse(body);
        Assert.Equal(code, json.RootElement.GetProperty("error").GetProperty("code").GetString());
        Assert.True(json.RootElement.GetProperty("error").TryGetProperty("traceId", out _));
    }
}
