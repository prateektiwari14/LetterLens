using LetterLens.Api.Models;

namespace LetterLens.Api.Services.Interfaces;

public interface IDocumentTextExtractor
{
    /// <summary>Extracts text per page from a PDF stream. Throws DocumentProcessingException for invalid, encrypted or image-only PDFs.</summary>
    ExtractedDocument ExtractFromPdf(Stream pdfStream);
}
