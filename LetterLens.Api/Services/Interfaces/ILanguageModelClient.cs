namespace LetterLens.Api.Services.Interfaces;

public interface ILanguageModelClient
{
    /// <summary>Sends a chat request and returns the raw JSON text produced by the model.</summary>
    Task<string> GetJsonCompletionAsync(string systemPrompt, string userPrompt, CancellationToken cancellationToken);

    /// <summary>Returns true if the configured endpoint answers at all (any HTTP response).</summary>
    Task<bool> IsReachableAsync(CancellationToken cancellationToken);
}
