namespace LetterLens.Api.Exceptions;

/// <summary>An expected, user- or upstream-facing failure with a stable error code and HTTP status.</summary>
public sealed class DocumentProcessingException : Exception
{
    public DocumentProcessingException(string code, string message, int statusCode, Exception? innerException = null)
        : base(message, innerException)
    {
        Code = code;
        StatusCode = statusCode;
    }

    public string Code { get; }

    public int StatusCode { get; }
}
