namespace LetterLens.Api.Services;

public static class SupportedLanguages
{
    private static readonly Dictionary<string, string> Languages = new(StringComparer.OrdinalIgnoreCase)
    {
        ["en"] = "English",
        ["nl"] = "Dutch",
        ["de"] = "German",
        ["fr"] = "French",
        ["es"] = "Spanish",
        ["hi"] = "Hindi",
    };

    public static IReadOnlyCollection<string> Codes => Languages.Keys;

    public static bool TryGetName(string? code, out string name)
    {
        name = string.Empty;
        return code is not null && Languages.TryGetValue(code.Trim(), out name!);
    }
}
