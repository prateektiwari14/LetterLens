using LetterLens.Api.Configuration;
using LetterLens.Api.Exceptions;
using LetterLens.Api.Models;
using LetterLens.Api.Services;
using LetterLens.Api.Services.Interfaces;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace LetterLens.Api.Tests;

public class PdfExtractionTests
{
	private static DocumentTextExtractor Create(FakeOcrClient? ocr = null, DocumentProcessingOptions? options = null) =>
		new(ocr ?? new FakeOcrClient(), Options.Create(options ?? new DocumentProcessingOptions()), NullLogger<DocumentTextExtractor>.Instance);

	private const string Page1 = "Hello first page with enough text";
	private const string Page2 = "Second page here with enough text";

	[Fact]
	public async Task DigitalPdf_ExtractsTextWithPageNumbers_WithoutOcr()
	{
		var ocr = new FakeOcrClient();
		using var stream = new MemoryStream(TestHelpers.BuildPdf(Page1, Page2));
		var doc = await Create(ocr).ExtractAsync(stream, DocumentFileKind.Pdf, CancellationToken.None);

		Assert.Equal(0, ocr.Calls);
		Assert.Equal(2, doc.PageCount);
		Assert.Equal(ExtractionMethod.PdfText, doc.Method);
		Assert.Contains("Hello first page", doc.Pages[0].Text);
		Assert.Equal(2, doc.Pages[1].PageNumber);
		Assert.Null(doc.Pages[0].Confidence);
		var prompt = doc.ToPromptText();
		Assert.Contains("[Page 1]", prompt);
		Assert.Contains("[Page 2]", prompt);
	}

	[Fact]
	public async Task ScannedPdf_UsesOcrForAllPages()
	{
		var ocr = new FakeOcrClient([new OcrPage(1, "Scanned text on page one", [0.95, 0.97])]);
		using var stream = new MemoryStream(TestHelpers.BuildPdf(""));
		var doc = await Create(ocr).ExtractAsync(stream, DocumentFileKind.Pdf, CancellationToken.None);

		Assert.Equal(1, ocr.Calls);
		Assert.Equal(ExtractionMethod.Ocr, doc.Method);
		Assert.Equal(0.96, doc.Pages[0].Confidence!.Value, 3);
		Assert.False(doc.Pages[0].IsLowConfidence);
		Assert.Contains("OCR text", doc.ToPromptText());
	}

	[Fact]
	public async Task MixedPdf_OcrsOnlyScannedPages_AndKeepsOrder()
	{
		var ocr = new FakeOcrClient([new OcrPage(2, "Scanned middle page text", [0.9])]);
		using var stream = new MemoryStream(TestHelpers.BuildPdf(Page1, "", Page2));
		var doc = await Create(ocr).ExtractAsync(stream, DocumentFileKind.Pdf, CancellationToken.None);

		Assert.Equal(1, ocr.Calls);
		Assert.Equal([2], ocr.LastPages);
		Assert.Equal(ExtractionMethod.Mixed, doc.Method);
		Assert.Equal([1, 2, 3], doc.Pages.Select(p => p.PageNumber));
		Assert.Equal(ExtractionMethod.PdfText, doc.Pages[0].Method);
		Assert.Equal(ExtractionMethod.Ocr, doc.Pages[1].Method);
		Assert.Contains("Scanned middle", doc.Pages[1].Text);
	}

	[Fact]
	public async Task Image_RunsOcr_AndReturnsPageMetadata()
	{
		var ocr = new FakeOcrClient([new OcrPage(1, "Letter from the tax office", [0.9, 0.92])]);
		using var stream = new MemoryStream(TestHelpers.PngBytes());
		var doc = await Create(ocr).ExtractAsync(stream, DocumentFileKind.Png, CancellationToken.None);

		Assert.Equal("image/png", ocr.LastContentType);
		Assert.Null(ocr.LastPages);
		Assert.Equal(ExtractionMethod.Ocr, doc.Method);
		Assert.Equal(1, doc.PageCount);
	}

	[Fact]
	public async Task LowConfidenceOcr_IsFlaggedWithWarning()
	{
		var ocr = new FakeOcrClient([new OcrPage(1, "Pay 1O0 euro before 3 Mareh", [0.4, 0.5, 0.9])]);
		using var stream = new MemoryStream(TestHelpers.PngBytes());
		var doc = await Create(ocr).ExtractAsync(stream, DocumentFileKind.Png, CancellationToken.None);

		Assert.True(doc.Pages[0].IsLowConfidence);
		Assert.Single(doc.Warnings);
		Assert.Contains("LOW CONFIDENCE", doc.ToPromptText());
	}

	[Fact]
	public async Task MissingOcrConfidence_IsNotReportedAs100Percent()
	{
		var ocr = new FakeOcrClient([new OcrPage(1, "Some recognised text", [])]);
		using var stream = new MemoryStream(TestHelpers.PngBytes());
		var doc = await Create(ocr).ExtractAsync(stream, DocumentFileKind.Png, CancellationToken.None);

		Assert.Null(doc.Pages[0].Confidence);
		Assert.False(doc.Pages[0].IsLowConfidence);
	}

	[Fact]
	public async Task OcrFailure_Propagates_AndDoesNotFabricateText()
	{
		var failure = new DocumentProcessingException("OCR_UNAVAILABLE", "down", 503);
		using var stream = new MemoryStream(TestHelpers.PngBytes());
		var ex = await Assert.ThrowsAsync<DocumentProcessingException>(() =>
			Create(new FakeOcrClient(failure: failure)).ExtractAsync(stream, DocumentFileKind.Png, CancellationToken.None));
		Assert.Equal("OCR_UNAVAILABLE", ex.Code);
	}

	[Fact]
	public async Task BlankPdf_WithEmptyOcr_ThrowsNoExtractableText()
	{
		using var stream = new MemoryStream(TestHelpers.BuildPdf(""));
		var ex = await Assert.ThrowsAsync<DocumentProcessingException>(() =>
			Create().ExtractAsync(stream, DocumentFileKind.Pdf, CancellationToken.None));
		Assert.Equal("NO_EXTRACTABLE_TEXT", ex.Code);
		Assert.Equal(422, ex.StatusCode);
	}

	[Fact]
	public async Task EmptyStream_ThrowsEmptyDocument()
	{
		using var stream = new MemoryStream();
		var ex = await Assert.ThrowsAsync<DocumentProcessingException>(() =>
			Create().ExtractAsync(stream, DocumentFileKind.Pdf, CancellationToken.None));
		Assert.Equal("EMPTY_DOCUMENT", ex.Code);
	}

	[Fact]
	public async Task NonPdfContent_ThrowsUnsupported()
	{
		using var stream = new MemoryStream("not a pdf at all"u8.ToArray());
		var ex = await Assert.ThrowsAsync<DocumentProcessingException>(() =>
			Create().ExtractAsync(stream, DocumentFileKind.Pdf, CancellationToken.None));
		Assert.Equal(415, ex.StatusCode);
	}

	[Fact]
	public async Task ImageWithMismatchedSignature_ThrowsUnsupported()
	{
		var ocr = new FakeOcrClient();
		using var stream = new MemoryStream(TestHelpers.BuildPdf(Page1));
		var ex = await Assert.ThrowsAsync<DocumentProcessingException>(() =>
			Create(ocr).ExtractAsync(stream, DocumentFileKind.Png, CancellationToken.None));
		Assert.Equal(415, ex.StatusCode);
		Assert.Equal(0, ocr.Calls);
	}

	[Fact]
	public async Task MalformedPdf_ThrowsMalformed()
	{
		using var stream = new MemoryStream("%PDF-1.4 garbage garbage"u8.ToArray());
		var ex = await Assert.ThrowsAsync<DocumentProcessingException>(() =>
			Create().ExtractAsync(stream, DocumentFileKind.Pdf, CancellationToken.None));
		Assert.Equal("MALFORMED_PDF", ex.Code);
	}

	[Fact]
	public async Task PageLimit_IsEnforced_BeforeOcr()
	{
		var ocr = new FakeOcrClient();
		using var stream = new MemoryStream(TestHelpers.BuildPdf(Page1, Page2, ""));
		var ex = await Assert.ThrowsAsync<DocumentProcessingException>(() =>
			Create(ocr, new DocumentProcessingOptions { MaxPages = 2 }).ExtractAsync(stream, DocumentFileKind.Pdf, CancellationToken.None));
		Assert.Equal("PAGE_LIMIT_EXCEEDED", ex.Code);
		Assert.Equal(0, ocr.Calls);
	}

	[Fact]
	public void Normalize_CollapsesWhitespaceButKeepsParagraphs()
	{
		Assert.Equal("a b\n\nc", DocumentTextExtractor.Normalize("a   b \r\n\r\n\r\n\r\n  c  "));
	}
}
