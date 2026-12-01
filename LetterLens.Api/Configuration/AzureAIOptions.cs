using Microsoft.Extensions.Options;

namespace LetterLens.Api.Configuration;

public sealed class AzureAIOptions
{
    public const string SectionName = "AzureAI";

    /// <summary>Resource base URL, e.g. https://&lt;resource&gt;.openai.azure.com (no path).</summary>
    public string Endpoint { get; set; } = string.Empty;

    /// <summary>Name of the GPT-4.1 mini deployment.</summary>
    public string DeploymentName { get; set; } = string.Empty;

    public string ApiKey { get; set; } = string.Empty;

    /// <summary>Leave empty to use the OpenAI-compatible v1 endpoint (/openai/v1/). Set to use the classic deployment-based endpoint.</summary>
    public string? ApiVersion { get; set; }

    public int TimeoutSeconds { get; set; } = 60;

    public int MaxRetries { get; set; } = 2;

    public int RetryBaseDelayMs { get; set; } = 1000;

    /// <summary>Sent as max_completion_tokens. Reasoning tokens count toward it.</summary>
    public int MaxOutputTokens { get; set; } = 8000;

    /// <summary>Optional. Leave unset for reasoning models such as gpt-5.x.</summary>
    public double? Temperature { get; set; }
}

public sealed class AzureAIOptionsValidator : IValidateOptions<AzureAIOptions>
{
    public ValidateOptionsResult Validate(string? name, AzureAIOptions options)
    {
        var errors = new List<string>();

        if (!Uri.TryCreate(options.Endpoint, UriKind.Absolute, out var uri) || (uri.Scheme != Uri.UriSchemeHttps && !uri.IsLoopback))
        {
            errors.Add("AzureAI:Endpoint must be an absolute HTTPS URL.");
        }

        if (string.IsNullOrWhiteSpace(options.DeploymentName))
        {
            errors.Add("AzureAI:DeploymentName is required.");
        }

        if (string.IsNullOrWhiteSpace(options.ApiKey))
        {
            errors.Add("AzureAI:ApiKey is required (use user secrets or environment variables).");
        }

        if (options.TimeoutSeconds is < 1 or > 300)
        {
            errors.Add("AzureAI:TimeoutSeconds must be between 1 and 300.");
        }

        if (options.MaxRetries is < 0 or > 5)
        {
            errors.Add("AzureAI:MaxRetries must be between 0 and 5.");
        }

        return errors.Count == 0 ? ValidateOptionsResult.Success : ValidateOptionsResult.Fail(errors);
    }
}
