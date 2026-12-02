using LetterLens.Api.Exceptions;
using LetterLens.Api.Models;
using LetterLens.Api.Services.Interfaces;

namespace LetterLens.Api.Services;

/// <summary>Single entry point for turning an uploaded file into text; shared by analysis and the extract endpoint so every feature uses the same OCR pipeline.</summary>
public static class DocumentIngestion
{
    public static async Task<(ExtractedDocument Document, string SourceType)> ExtractFileAsync(
        IFormFile file, IDocumentTextExtractor extractor, CancellationToken cancellationToken)
    {
        DocumentFileTypes.TryResolve(file.FileName, file.ContentType, out var kind);
        await using var stream = file.OpenReadStream();
        var document = await extractor.ExtractAsync(stream, kind, cancellationToken);

        if (document.CharacterCount > AnalysisRequestValidator.MaxTextCharacters)
        {
            throw new DocumentProcessingException("DOCUMENT_TOO_LONG",
                $"The PDF text exceeds the maximum of {AnalysisRequestValidator.MaxTextCharacters:N0} characters.", StatusCodes.Status422UnprocessableEntity);
        }

        return (document, kind.ToString());
    }
}
