using System.Text.RegularExpressions;

namespace LetterLens.Api.Prompts;

/// <summary>Keeps untrusted text (documents, questions, history, file names) from forging prompt delimiters.</summary>
public static class PromptSanitizer
{
    private static readonly Regex DelimiterRegex = new(@"<(\s*/?\s*)(document|documents|conversation|question|turn)\b", RegexOptions.IgnoreCase | RegexOptions.Compiled);

    public static string Neutralize(string text) => DelimiterRegex.Replace(text, "< $1$2");

    /// <summary>Safe single-line label for an attribute value.</summary>
    public static string Label(string? name, string fallback, int maxLength = 120)
    {
        if (string.IsNullOrWhiteSpace(name))
        {
            return fallback;
        }

        var cleaned = new string(name.Where(c => !char.IsControl(c) && c is not ('<' or '>' or '"')).ToArray()).Trim();
        if (cleaned.Length > maxLength)
        {
            cleaned = cleaned[..maxLength];
        }

        return cleaned.Length == 0 ? fallback : cleaned;
    }
}
