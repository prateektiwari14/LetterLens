using LetterLens.Api.Exceptions;
using LetterLens.Api.Models;
using LetterLens.Api.Models.Requests;
using LetterLens.Api.Services;
using LetterLens.Api.Services.Interfaces;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging.Abstractions;
using UglyToad.PdfPig.Writer;
using UglyToad.PdfPig.Core;
using UglyToad.PdfPig.Fonts.Standard14Fonts;

namespace LetterLens.Api.Tests;

internal static class TestHelpers
{
    public static IFormFile PdfFile(byte[] bytes, string name = "letter.pdf", string contentType = "application/pdf")
    {
        var stream = new MemoryStream(bytes);
        return new FormFile(stream, 0, bytes.Length, "file", name) { Headers = new HeaderDictionary(), ContentType = contentType };
    }

    public static byte[] PngBytes() => [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 0];

    public static IFormFile File(byte[] bytes, string name, string contentType)
    {
        var stream = new MemoryStream(bytes);
        return new FormFile(stream, 0, bytes.Length, "file", name) { Headers = new HeaderDictionary(), ContentType = contentType };
    }

    public static byte[] BuildPdf(params string[] pageTexts)
    {
        var builder = new PdfDocumentBuilder();
        var font = builder.AddStandard14Font(Standard14Font.Helvetica);
        foreach (var text in pageTexts)
        {
            var page = builder.AddPage(595, 842);
            if (text.Length > 0)
            {
                page.AddText(text, 12, new PdfPoint(25, 700), font);
            }
        }

        return builder.Build();
    }

    public static string ValidJson(string? extra = null) => """
        {
          "documentType": "Tax letter", "sender": "Belastingdienst", "originalLanguage": "Dutch",
          "outputLanguage": "English", "summary": "Pay your tax.", "explanation": "You owe tax.",
          "importantDates": [ { "description": "Payment due", "date": "2025-03-01", "originalDateText": "1 maart 2025", "evidence": "betalen voor 1 maart 2025", "pageNumber": 1, "confidence": "high" } ],
          "actionItems": [ { "description": "Pay", "deadline": null, "evidence": "betalen", "pageNumber": null, "priority": "high" } ],
          "consequences": [], "suggestedNextStep": "Pay.", "suggestedResponse": "Hello", "uncertainties": []
        }
        """;
}

internal sealed class FakeLanguageModel(string response) : ILanguageModelClient
{
    public string? LastSystemPrompt { get; private set; }
    public string? LastUserPrompt { get; private set; }
    public int Calls { get; private set; }

    public Task<string> GetJsonCompletionAsync(string systemPrompt, string userPrompt, CancellationToken cancellationToken)
    {
        Calls++;
        LastSystemPrompt = systemPrompt;
        LastUserPrompt = userPrompt;
        return Task.FromResult(response);
    }

    public Task<bool> IsReachableAsync(CancellationToken cancellationToken) => Task.FromResult(true);
}

internal sealed class FakeExtractor(ExtractedDocument document) : IDocumentTextExtractor
{
    public Task<ExtractedDocument> ExtractAsync(Stream stream, DocumentFileKind kind, CancellationToken cancellationToken) => Task.FromResult(document);
}

internal sealed class FakeOcrClient(IReadOnlyList<OcrPage>? pages = null, Exception? failure = null) : IOcrClient
{
    public int Calls { get; private set; }
    public IReadOnlyCollection<int>? LastPages { get; private set; }
    public string? LastContentType { get; private set; }

    public Task<IReadOnlyList<OcrPage>> ReadAsync(byte[] content, string contentType, IReadOnlyCollection<int>? requested, CancellationToken cancellationToken)
    {
        Calls++;
        LastPages = requested;
        LastContentType = contentType;
        if (failure is not null)
        {
            throw failure;
        }

        return Task.FromResult(pages ?? []);
    }
}
