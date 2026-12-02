namespace LetterLens.Api.Services;

public enum DocumentFileKind
{
    Pdf,
    Jpeg,
    Png,
    Tiff,
}

/// <summary>Maps extension and MIME type to a supported file kind and checks the real file signature.</summary>
public static class DocumentFileTypes
{
    public const string SupportedDescription = "PDF, JPG, JPEG, PNG, TIF, TIFF";

    public static bool TryResolve(string? fileName, string? contentType, out DocumentFileKind kind)
    {
        kind = default;
        var mime = (contentType ?? string.Empty).Split(';')[0].Trim().ToLowerInvariant();

        switch (Path.GetExtension(fileName ?? string.Empty).ToLowerInvariant())
        {
            case ".pdf" when mime == "application/pdf":
                kind = DocumentFileKind.Pdf;
                return true;
            case ".jpg" or ".jpeg" when mime is "image/jpeg" or "image/jpg":
                kind = DocumentFileKind.Jpeg;
                return true;
            case ".png" when mime == "image/png":
                kind = DocumentFileKind.Png;
                return true;
            case ".tif" or ".tiff" when mime is "image/tiff" or "image/tif":
                kind = DocumentFileKind.Tiff;
                return true;
            default:
                return false;
        }
    }

    public static bool MatchesSignature(DocumentFileKind kind, ReadOnlySpan<byte> data) => kind switch
    {
        DocumentFileKind.Pdf => data.StartsWith("%PDF-"u8),
        DocumentFileKind.Jpeg => data.StartsWith(new byte[] { 0xFF, 0xD8, 0xFF }),
        DocumentFileKind.Png => data.StartsWith(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A }),
        DocumentFileKind.Tiff => data.StartsWith(new byte[] { 0x49, 0x49, 0x2A, 0x00 }) || data.StartsWith(new byte[] { 0x4D, 0x4D, 0x00, 0x2A }),
        _ => false,
    };

    public static string ContentType(DocumentFileKind kind) => kind switch
    {
        DocumentFileKind.Pdf => "application/pdf",
        DocumentFileKind.Jpeg => "image/jpeg",
        DocumentFileKind.Png => "image/png",
        DocumentFileKind.Tiff => "image/tiff",
        _ => "application/octet-stream",
    };
}
