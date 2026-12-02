using Microsoft.Extensions.Options;

namespace LetterLens.Api.Configuration;

/// <summary>Upload limits and extraction heuristics. Bound from the "DocumentProcessing" section.</summary>
public sealed class DocumentProcessingOptions
{
    public const string SectionName = "DocumentProcessing";

    public long MaxFileBytes { get; set; } = 10 * 1024 * 1024;

    public int MaxPages { get; set; } = 20;

    /// <summary>A PDF page with fewer letters/digits than this is treated as having no usable embedded text and is sent to OCR.</summary>
    public int MinUsablePageCharacters { get; set; } = 25;

    /// <summary>OCR confidence (0-1) below which a page or word is flagged as low confidence.</summary>
    public double LowConfidenceThreshold { get; set; } = 0.8;
}

public sealed class DocumentProcessingOptionsValidator : IValidateOptions<DocumentProcessingOptions>
{
    public ValidateOptionsResult Validate(string? name, DocumentProcessingOptions options)
    {
        var errors = new List<string>();
        if (options.MaxFileBytes is < 1 or > 50 * 1024 * 1024)
        {
            errors.Add("DocumentProcessing:MaxFileBytes must be between 1 and 52428800.");
        }

        if (options.MaxPages is < 1 or > 200)
        {
            errors.Add("DocumentProcessing:MaxPages must be between 1 and 200.");
        }

        if (options.MinUsablePageCharacters < 0)
        {
            errors.Add("DocumentProcessing:MinUsablePageCharacters must not be negative.");
        }

        if (options.LowConfidenceThreshold is < 0 or > 1)
        {
            errors.Add("DocumentProcessing:LowConfidenceThreshold must be between 0 and 1.");
        }

        return errors.Count == 0 ? ValidateOptionsResult.Success : ValidateOptionsResult.Fail(errors);
    }
}

/// <summary>Azure AI Document Intelligence (OCR). Optional: when not configured, digital PDFs and pasted text still work.</summary>
public sealed class DocumentIntelligenceOptions
{
    public const string SectionName = "DocumentIntelligence";

    /// <summary>Resource base URL, e.g. https://&lt;resource&gt;.cognitiveservices.azure.com</summary>
    public string Endpoint { get; set; } = string.Empty;

    public string ApiKey { get; set; } = string.Empty;

    public string ModelId { get; set; } = "prebuilt-read";

    public string ApiVersion { get; set; } = "2024-11-30";

    /// <summary>Total time allowed for one OCR operation (submit and poll).</summary>
    public int TimeoutSeconds { get; set; } = 60;

    public int PollIntervalMs { get; set; } = 1000;

    public bool IsConfigured => !string.IsNullOrWhiteSpace(Endpoint) && !string.IsNullOrWhiteSpace(ApiKey);
}

public sealed class DocumentIntelligenceOptionsValidator : IValidateOptions<DocumentIntelligenceOptions>
{
    public ValidateOptionsResult Validate(string? name, DocumentIntelligenceOptions options)
    {
        var errors = new List<string>();
        var hasEndpoint = !string.IsNullOrWhiteSpace(options.Endpoint);
        var hasKey = !string.IsNullOrWhiteSpace(options.ApiKey);

        if (hasEndpoint != hasKey)
        {
            errors.Add("DocumentIntelligence:Endpoint and DocumentIntelligence:ApiKey must be set together (use user secrets or environment variables).");
        }

        if (hasEndpoint && (!Uri.TryCreate(options.Endpoint, UriKind.Absolute, out var uri) || (uri.Scheme != Uri.UriSchemeHttps && !uri.IsLoopback)))
        {
            errors.Add("DocumentIntelligence:Endpoint must be an absolute HTTPS URL.");
        }

        if (string.IsNullOrWhiteSpace(options.ModelId))
        {
            errors.Add("DocumentIntelligence:ModelId is required.");
        }

        if (string.IsNullOrWhiteSpace(options.ApiVersion))
        {
            errors.Add("DocumentIntelligence:ApiVersion is required.");
        }

        if (options.TimeoutSeconds is < 1 or > 300)
        {
            errors.Add("DocumentIntelligence:TimeoutSeconds must be between 1 and 300.");
        }

        if (options.PollIntervalMs is < 100 or > 10_000)
        {
            errors.Add("DocumentIntelligence:PollIntervalMs must be between 100 and 10000.");
        }

        return errors.Count == 0 ? ValidateOptionsResult.Success : ValidateOptionsResult.Fail(errors);
    }
}
