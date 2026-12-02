namespace LetterLens.Api.Models.Requests;

/// <summary>Role is "user" or "assistant".</summary>
public sealed record ConversationTurn(string? Role, string? Content);

/// <summary>Stateless: the client sends the extracted text and the conversation so far with every question.</summary>
public sealed class AskQuestionRequest
{
    public string? DocumentText { get; set; }

    public string? DocumentName { get; set; }

    public string? Question { get; set; }

    public List<ConversationTurn>? ConversationHistory { get; set; }

    public string? OutputLanguage { get; set; }
}
