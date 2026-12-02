using System.Net;
using System.Text;
using LetterLens.Api.Configuration;
using LetterLens.Api.Exceptions;
using LetterLens.Api.Models;
using LetterLens.Api.Models.Requests;
using LetterLens.Api.Services;
using LetterLens.Api.Services.Interfaces;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace LetterLens.Api.Tests;

public class OcrAndContractTests
{
    private sealed class StubHandler(Func<HttpRequestMessage, HttpResponseMessage> respond) : HttpMessageHandler
    {
        public List<HttpRequestMessage> Requests { get; } = [];

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Requests.Add(request);
            return Task.FromResult(respond(request));
        }
    }

    private const string SucceededJson = """
        { "status": "succeeded", "analyzeResult": { "pages": [
          { "pageNumber": 2, "words": [ {"content":"Hallo","confidence":0.9}, {"content":"Welt","confidence":0.7} ],
            "lines": [ {"content":"Hallo Welt"} ] } ] } }
        """;

    private static DocumentIntelligenceOcrClient CreateClient(StubHandler handler, DocumentIntelligenceOptions? options = null) =>
        new(new HttpClient(handler),
            Options.Create(options ?? new DocumentIntelligenceOptions { Endpoint = "https://example.cognitiveservices.azure.com", ApiKey = "k", PollIntervalMs = 1 }),
            NullLogger<DocumentIntelligenceOcrClient>.Instance);

    private static HttpResponseMessage Accepted(string location = "https://example.cognitiveservices.azure.com/op/1")
    {
        var response = new HttpResponseMessage(HttpStatusCode.Accepted);
        response.Headers.Add("Operation-Location", location);
        return response;
    }

    private static HttpResponseMessage Json(string json) =>
        new(HttpStatusCode.OK) { Content = new StringContent(json, Encoding.UTF8, "application/json") };

    [Fact]
    public async Task OcrClient_UsesReadModelAndApiVersion_AndParsesPages()
    {
        var handler = new StubHandler(r => r.Method == HttpMethod.Post ? Accepted() : Json(SucceededJson));
        var pages = await CreateClient(handler).ReadAsync([1, 2, 3], "application/pdf", [2], CancellationToken.None);

        var submit = handler.Requests[0].RequestUri!.ToString();
        Assert.Contains("documentModels/prebuilt-read:analyze", submit);
        Assert.Contains("api-version=2024-11-30", submit);
        Assert.Contains("pages=2", submit);
        Assert.Equal(2, pages[0].PageNumber);
        Assert.Equal("Hallo Welt", pages[0].Text);
        Assert.Equal(2, pages[0].WordConfidences.Count);
    }

    [Fact]
    public async Task OcrClient_NotConfigured_Throws503()
    {
        var client = CreateClient(new StubHandler(_ => Accepted()), new DocumentIntelligenceOptions());
        var ex = await Assert.ThrowsAsync<DocumentProcessingException>(() => client.ReadAsync([1], "image/png", null, CancellationToken.None));
        Assert.Equal("OCR_NOT_CONFIGURED", ex.Code);
    }

    [Theory]
    [InlineData(HttpStatusCode.InternalServerError, "OCR_UNAVAILABLE", 503)]
    [InlineData(HttpStatusCode.Unauthorized, "OCR_UNAVAILABLE", 503)]
    [InlineData(HttpStatusCode.TooManyRequests, "OCR_RATE_LIMITED", 429)]
    [InlineData(HttpStatusCode.BadRequest, "UNREADABLE_DOCUMENT", 422)]
    public async Task OcrClient_MapsServiceFailures_WithoutLeakingDetails(HttpStatusCode status, string code, int expected)
    {
        var handler = new StubHandler(_ => new HttpResponseMessage(status) { Content = new StringContent("secret azure detail") });
        var ex = await Assert.ThrowsAsync<DocumentProcessingException>(() => CreateClient(handler).ReadAsync([1], "image/png", null, CancellationToken.None));
        Assert.Equal(code, ex.Code);
        Assert.Equal(expected, ex.StatusCode);
        Assert.DoesNotContain("secret", ex.Message);
    }

    [Fact]
    public async Task OcrClient_RejectsOperationLocationOnOtherHost()
    {
        var handler = new StubHandler(_ => Accepted("https://evil.example.com/op"));
        var ex = await Assert.ThrowsAsync<DocumentProcessingException>(() => CreateClient(handler).ReadAsync([1], "image/png", null, CancellationToken.None));
        Assert.Equal("OCR_INVALID_RESPONSE", ex.Code);
        Assert.Single(handler.Requests);
    }

    [Fact]
    public async Task OcrClient_NetworkFailure_Throws503()
    {
        var handler = new StubHandler(_ => throw new HttpRequestException("boom secret"));
        var ex = await Assert.ThrowsAsync<DocumentProcessingException>(() => CreateClient(handler).ReadAsync([1], "image/png", null, CancellationToken.None));
        Assert.Equal("OCR_UNAVAILABLE", ex.Code);
        Assert.DoesNotContain("secret", ex.Message);
    }

    [Fact]
    public async Task OcrClient_Timeout_Throws504()
    {
        var handler = new StubHandler(r => r.Method == HttpMethod.Post ? Accepted() : Json("""{ "status": "running" }"""));
        var options = new DocumentIntelligenceOptions { Endpoint = "https://example.cognitiveservices.azure.com", ApiKey = "k", PollIntervalMs = 10, TimeoutSeconds = 1 };
        var ex = await Assert.ThrowsAsync<DocumentProcessingException>(() => CreateClient(handler, options).ReadAsync([1], "image/png", null, CancellationToken.None));
        Assert.Equal("OCR_TIMEOUT", ex.Code);
        Assert.Equal(504, ex.StatusCode);
    }

    [Theory]
    [InlineData("scan.png", "image/png")]
    [InlineData("scan.JPG", "image/jpeg")]
    [InlineData("scan.jpeg", "image/jpeg")]
    [InlineData("scan.tif", "image/tiff")]
    [InlineData("scan.tiff", "image/tiff")]
    [InlineData("letter.pdf", "application/pdf")]
    public void SupportedFileTypes_AreAccepted(string name, string mime) =>
        AnalysisRequestValidator.Validate(new AnalysisRequest { File = TestHelpers.File([1], name, mime), OutputLanguage = "en" });

    [Theory]
    [InlineData("scan.gif", "image/gif")]
    [InlineData("scan.bmp", "image/bmp")]
    [InlineData("scan.png", "application/pdf")]
    [InlineData("scan.heic", "image/heic")]
    public void UnsupportedImageFormats_AreRejectedWith415(string name, string mime)
    {
        var ex = Assert.Throws<DocumentProcessingException>(() =>
            AnalysisRequestValidator.Validate(new AnalysisRequest { File = TestHelpers.File([1], name, mime), OutputLanguage = "en" }));
        Assert.Equal(415, ex.StatusCode);
    }

    [Fact]
    public void ConfigurableFileSizeLimit_IsEnforced()
    {
        var file = TestHelpers.File(new byte[2048], "a.png", "image/png");
        var ex = Assert.Throws<DocumentProcessingException>(() =>
            AnalysisRequestValidator.Validate(new AnalysisRequest { File = file, OutputLanguage = "en" }, new DocumentProcessingOptions { MaxFileBytes = 1024 }));
        Assert.Equal(413, ex.StatusCode);
    }

    [Fact]
    public async Task PastedText_DoesNotInvokeOcr_AndHasNoExtractionInfo()
    {
        var ocr = new FakeOcrClient();
        var extractor = new DocumentTextExtractor(ocr, Options.Create(new DocumentProcessingOptions()), NullLogger<DocumentTextExtractor>.Instance);
        var service = new DocumentAnalysisService(extractor, new FakeLanguageModel(TestHelpers.ValidJson()), NullLogger<DocumentAnalysisService>.Instance);

        var result = await service.AnalyzeAsync(new AnalysisRequest { Text = "Betaal voor 1 maart", OutputLanguage = "en" }, CancellationToken.None);

        Assert.Equal(0, ocr.Calls);
        Assert.Null(result.Extraction);
    }

    [Fact]
    public async Task ImageUpload_ReturnsExtractionMetadata_WithoutDocumentText()
    {
        var ocr = new FakeOcrClient([new OcrPage(1, "Brief van de gemeente", [0.5, 0.6])]);
        var extractor = new DocumentTextExtractor(ocr, Options.Create(new DocumentProcessingOptions()), NullLogger<DocumentTextExtractor>.Instance);
        var service = new DocumentAnalysisService(extractor, new FakeLanguageModel(TestHelpers.ValidJson()), NullLogger<DocumentAnalysisService>.Instance);
        var file = TestHelpers.File(TestHelpers.PngBytes(), "brief.png", "image/png");

        var result = await service.AnalyzeAsync(new AnalysisRequest { File = file, OutputLanguage = "en" }, CancellationToken.None);

        Assert.NotNull(result.Extraction);
        Assert.Equal("OCR", result.Extraction!.Method);
        Assert.True(result.Extraction.Pages[0].LowConfidence);
        Assert.NotEmpty(result.Extraction.Warnings);
    }

    [Fact]
    public async Task OcrFailure_DoesNotCallModel()
    {
        var ocr = new FakeOcrClient(failure: new DocumentProcessingException("OCR_UNAVAILABLE", "down", 503));
        var extractor = new DocumentTextExtractor(ocr, Options.Create(new DocumentProcessingOptions()), NullLogger<DocumentTextExtractor>.Instance);
        var model = new FakeLanguageModel(TestHelpers.ValidJson());
        var service = new DocumentAnalysisService(extractor, model, NullLogger<DocumentAnalysisService>.Instance);
        var file = TestHelpers.File(TestHelpers.PngBytes(), "brief.png", "image/png");

        await Assert.ThrowsAsync<DocumentProcessingException>(() =>
            service.AnalyzeAsync(new AnalysisRequest { File = file, OutputLanguage = "en" }, CancellationToken.None));
        Assert.Equal(0, model.Calls);
    }

    [Fact]
    public void Parser_LegacyJson_StillParses_WithSafeDefaults()
    {
        var result = AnalysisResultParser.Parse(TestHelpers.ValidJson(), "en");
        Assert.Equal("SuggestedAction", result.ActionItems[0].ActionType);
        Assert.False(result.RequiresAction);
        Assert.False(result.ActionItems[0].Completed);
        Assert.Null(result.ActionItems[0].DueDate);
        Assert.Empty(result.EvidenceReferences!);
    }

    private const string ActionJson = """
        {
          "documentType": "Tax letter", "sender": "Belastingdienst", "recipient": "J. Jansen", "originalLanguage": "Dutch", "summary": "s", "explanation": "e",
          "attentionLevel": "HIGH",
          "importantDates": [ { "description": "Objection period", "dateType": "deadline", "date": null, "originalDateText": "binnen zes weken", "evidence": "binnen zes weken na dagtekening", "pageNumber": 2, "confidence": "low", "confidenceNote": "Start date unclear", "needsVerification": true } ],
          "actionItems": [
            { "description": "Pay the amount", "reason": "Stated in letter", "actionType": "ExplicitRequirement", "deadline": "binnen zes weken", "dueDate": null, "evidence": "U moet betalen", "pageNumber": 2, "priority": "high", "completed": true },
            { "description": "Call the office", "reason": "Clarify", "actionType": "whatever", "priority": "low" } ],
          "consequences": [ { "description": "Fine", "kind": "Stated", "evidence": "boete", "pageNumber": 2 } ],
          "uncertainties": [ "Exact deadline needs verification" ],
          "evidenceReferences": [ { "pageNumber": 2, "excerpt": "U moet betalen" }, { "pageNumber": 1, "excerpt": " " } ]
        }
        """;

    [Fact]
    public void Parser_NewContract_DistinguishesExplicitFromSuggested_AndKeepsEvidence()
    {
        var result = AnalysisResultParser.Parse(ActionJson, "en");

        Assert.Equal("ExplicitRequirement", result.ActionItems[0].ActionType);
        Assert.Equal("SuggestedAction", result.ActionItems[1].ActionType);
        Assert.False(result.ActionItems[0].Completed);
        Assert.True(result.RequiresAction);
        Assert.Equal("High", result.AttentionLevel);
        Assert.Equal("J. Jansen", result.Recipient);
        Assert.Null(result.ImportantDates[0].Date);
        Assert.True(result.ImportantDates[0].NeedsVerification);
        Assert.Equal("binnen zes weken", result.ImportantDates[0].OriginalDateText);
        var evidence = Assert.Single(result.EvidenceReferences!);
        Assert.Equal(2, evidence.PageNumber);
    }

    [Fact]
    public void Prompt_ContainsAccuracyAndOcrRules()
    {
        var prompt = LetterLens.Api.Prompts.DocumentAnalysisPrompt.BuildSystemPrompt("English");
        Assert.Contains("ExplicitRequirement", prompt);
        Assert.Contains("Never silently calculate a deadline", prompt);
        Assert.Contains("OCR", prompt);
        Assert.Contains("evidenceReferences", prompt);
    }
}
