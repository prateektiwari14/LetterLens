using LetterLens.Api.Exceptions;
using LetterLens.Api.Models.Requests;
using LetterLens.Api.Services;

namespace LetterLens.Api.Tests;

public class ValidationTests
{
    [Theory]
    [InlineData("en")]
    [InlineData("nl")]
    [InlineData("de")]
    [InlineData("fr")]
    [InlineData("es")]
    [InlineData("HI")]
    public void SupportedLanguages_AreAccepted(string code) =>
        Assert.Equal(code.ToLowerInvariant(), AnalysisRequestValidator.Validate(new AnalysisRequest { Text = "hello", OutputLanguage = code }));

    [Theory]
    [InlineData("xx", 400)]
    [InlineData("", 400)]
    [InlineData(null, 400)]
    public void UnsupportedLanguage_IsRejected(string? code, int status)
    {
        var ex = Assert.Throws<DocumentProcessingException>(() => AnalysisRequestValidator.Validate(new AnalysisRequest { Text = "hello", OutputLanguage = code }));
        Assert.Equal(status, ex.StatusCode);
        Assert.Equal("INVALID_OUTPUT_LANGUAGE", ex.Code);
    }

    [Fact]
    public void NoDocument_IsRejected()
    {
        var ex = Assert.Throws<DocumentProcessingException>(() => AnalysisRequestValidator.Validate(new AnalysisRequest { OutputLanguage = "en" }));
        Assert.Equal("NO_DOCUMENT", ex.Code);
    }

    [Fact]
    public void WhitespaceText_IsRejected()
    {
        var ex = Assert.Throws<DocumentProcessingException>(() => AnalysisRequestValidator.Validate(new AnalysisRequest { Text = "  \n\t ", OutputLanguage = "en" }));
        Assert.Equal("EMPTY_DOCUMENT", ex.Code);
    }

    [Fact]
    public void TextAtLimit_IsAccepted_AndOverLimitRejected()
    {
        AnalysisRequestValidator.Validate(new AnalysisRequest { Text = new string('a', 90_000), OutputLanguage = "en" });
        var ex = Assert.Throws<DocumentProcessingException>(() =>
            AnalysisRequestValidator.Validate(new AnalysisRequest { Text = new string('a', 90_001), OutputLanguage = "en" }));
        Assert.Equal(413, ex.StatusCode);
    }

    [Fact]
    public void NonPdfFile_IsRejectedWith415()
    {
        var file = TestHelpers.PdfFile([1, 2, 3], "a.txt", "text/plain");
        var ex = Assert.Throws<DocumentProcessingException>(() => AnalysisRequestValidator.Validate(new AnalysisRequest { File = file, OutputLanguage = "en" }));
        Assert.Equal(415, ex.StatusCode);
    }

    [Fact]
    public void OversizedFile_IsRejectedWith413()
    {
        var file = TestHelpers.PdfFile(new byte[10 * 1024 * 1024 + 1]);
        var ex = Assert.Throws<DocumentProcessingException>(() => AnalysisRequestValidator.Validate(new AnalysisRequest { File = file, OutputLanguage = "en" }));
        Assert.Equal(413, ex.StatusCode);
    }

    [Fact]
    public void File_TakesPrecedenceOverText_EvenWhenTextInvalid()
    {
        var file = TestHelpers.PdfFile([1]);
        AnalysisRequestValidator.Validate(new AnalysisRequest { File = file, Text = "   ", OutputLanguage = "en" });
    }
}
