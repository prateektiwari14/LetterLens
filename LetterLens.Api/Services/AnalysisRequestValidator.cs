using LetterLens.Api.Configuration;
using LetterLens.Api.Exceptions;
using LetterLens.Api.Models.Requests;

namespace LetterLens.Api.Services;

public static class AnalysisRequestValidator
{
    public const int MaxTextCharacters = 90_000;

    /// <summary>Validates the request and returns the normalized (lower-case) output language code.</summary>
    public static string Validate(AnalysisRequest request, DocumentProcessingOptions? options = null)
    {
        options ??= new DocumentProcessingOptions();
        if (string.IsNullOrWhiteSpace(request.OutputLanguage))
        {
            throw new DocumentProcessingException("INVALID_OUTPUT_LANGUAGE",
                $"outputLanguage is required. Supported values: {string.Join(", ", SupportedLanguages.Codes)}.", StatusCodes.Status400BadRequest);
        }

        if (!SupportedLanguages.TryGetName(request.OutputLanguage, out _))
        {
            throw new DocumentProcessingException("INVALID_OUTPUT_LANGUAGE",
                $"Unsupported outputLanguage. Supported values: {string.Join(", ", SupportedLanguages.Codes)}.", StatusCodes.Status400BadRequest);
        }

        var code = request.OutputLanguage.Trim().ToLowerInvariant();

        if (request.File is null && request.Text is null)
        {
            throw new DocumentProcessingException("NO_DOCUMENT", "Provide either a PDF file or document text.", StatusCodes.Status400BadRequest);
        }

        // Precedence: when a file is supplied it is used and any text is ignored.
        if (request.File is not null)
        {
            ValidateFile(request.File, options);
        }
        else
        {
            ValidateText(request.Text!);
        }

        return code;
    }

    public static void ValidateFile(IFormFile file, DocumentProcessingOptions options)
    {
        if (file.Length == 0)
        {
            throw new DocumentProcessingException("EMPTY_DOCUMENT", "The uploaded file is empty.", StatusCodes.Status400BadRequest);
        }

        if (file.Length > options.MaxFileBytes)
        {
            throw new DocumentProcessingException("FILE_TOO_LARGE",
                $"The file exceeds the maximum size of {options.MaxFileBytes / (1024.0 * 1024.0):0.##} MB.", StatusCodes.Status413PayloadTooLarge);
        }

        if (!DocumentFileTypes.TryResolve(file.FileName, file.ContentType, out _))
        {
            throw new DocumentProcessingException("UNSUPPORTED_FILE_TYPE",
                $"Unsupported file type. Supported formats: {DocumentFileTypes.SupportedDescription}.", StatusCodes.Status415UnsupportedMediaType);
        }
    }

    private static void ValidateText(string text)
    {
        if (string.IsNullOrWhiteSpace(text))
        {
            throw new DocumentProcessingException("EMPTY_DOCUMENT", "The document text is empty.", StatusCodes.Status400BadRequest);
        }

        if (text.Length > MaxTextCharacters)
        {
            throw new DocumentProcessingException("TEXT_TOO_LONG",
                $"The document text exceeds the maximum of {MaxTextCharacters:N0} characters.", StatusCodes.Status413PayloadTooLarge);
        }
    }
}
