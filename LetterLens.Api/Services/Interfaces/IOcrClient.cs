namespace LetterLens.Api.Services.Interfaces;

/// <summary>OCR result for one page. WordConfidences are 0-1 values and empty when the service returned none.</summary>
public sealed record OcrPage(int PageNumber, string Text, IReadOnlyList<double> WordConfidences);

public interface IOcrClient
{
    /// <summary>
    /// Runs OCR. When <paramref name="pages"/> is supplied only those 1-based pages are processed.
    /// Throws DocumentProcessingException for unavailable, timed-out or unreadable-document failures.
    /// </summary>
    Task<IReadOnlyList<OcrPage>> ReadAsync(byte[] content, string contentType, IReadOnlyCollection<int>? pages, CancellationToken cancellationToken);
}
