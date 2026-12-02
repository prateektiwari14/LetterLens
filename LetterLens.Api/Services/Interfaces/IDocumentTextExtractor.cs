using LetterLens.Api.Models;

namespace LetterLens.Api.Services.Interfaces;

public interface IDocumentTextExtractor
{
    /// <summary>
    /// Extracts text per page from a PDF or image. PDFs use embedded text first and OCR only the pages lacking it.
    /// Throws DocumentProcessingException for invalid, encrypted, unreadable or textless documents and OCR failures.
    /// </summary>
    Task<ExtractedDocument> ExtractAsync(Stream stream, DocumentFileKind kind, CancellationToken cancellationToken);
}
