using LetterLens.Api.Exceptions;
using LetterLens.Api.Services;
using Microsoft.Extensions.Logging.Abstractions;

namespace LetterLens.Api.Tests;

public class PdfExtractionTests
{
    private readonly DocumentTextExtractor _extractor = new(NullLogger<DocumentTextExtractor>.Instance);

    [Fact]
    public void ExtractsTextWithPageNumbers()
    {
        using var stream = new MemoryStream(TestHelpers.BuildPdf("Hello first page", "Second page here"));
        var doc = _extractor.ExtractFromPdf(stream);

        Assert.Equal(2, doc.PageCount);
        Assert.Contains("Hello first page", doc.Pages[0].Text);
        Assert.Equal(2, doc.Pages[1].PageNumber);
        var prompt = doc.ToPromptText();
        Assert.Contains("[Page 1]", prompt);
        Assert.Contains("[Page 2]", prompt);
    }

    [Fact]
    public void ImageOnlyPdf_ThrowsNoExtractableText()
    {
        using var stream = new MemoryStream(TestHelpers.BuildPdf(""));
        var ex = Assert.Throws<DocumentProcessingException>(() => _extractor.ExtractFromPdf(stream));
        Assert.Equal("NO_EXTRACTABLE_TEXT", ex.Code);
        Assert.Equal(422, ex.StatusCode);
    }

    [Fact]
    public void NonPdfContent_ThrowsUnsupported()
    {
        using var stream = new MemoryStream("not a pdf at all"u8.ToArray());
        var ex = Assert.Throws<DocumentProcessingException>(() => _extractor.ExtractFromPdf(stream));
        Assert.Equal(415, ex.StatusCode);
    }

    [Fact]
    public void MalformedPdf_ThrowsMalformed()
    {
        using var stream = new MemoryStream("%PDF-1.4 garbage garbage"u8.ToArray());
        var ex = Assert.Throws<DocumentProcessingException>(() => _extractor.ExtractFromPdf(stream));
        Assert.Equal("MALFORMED_PDF", ex.Code);
    }

    [Fact]
    public void Normalize_CollapsesWhitespaceButKeepsParagraphs()
    {
        Assert.Equal("a b\n\nc", DocumentTextExtractor.Normalize("a   b \r\n\r\n\r\n\r\n  c  "));
    }
}
