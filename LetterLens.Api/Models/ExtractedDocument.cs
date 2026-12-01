using System.Text;

namespace LetterLens.Api.Models;

public sealed record PageText(int PageNumber, string Text);

/// <summary>Document text with optional page boundaries (pasted text has a single unnumbered page).</summary>
public sealed record ExtractedDocument(IReadOnlyList<PageText> Pages, bool HasPageNumbers)
{
    public int PageCount => Pages.Count;

    public int CharacterCount => Pages.Sum(p => p.Text.Length);

    public static ExtractedDocument FromText(string text) =>
        new([new PageText(1, text.Trim())], HasPageNumbers: false);

    /// <summary>Text representation sent to the model, with [Page N] markers when page numbers are known.</summary>
    public string ToPromptText()
    {
        if (!HasPageNumbers)
        {
            return string.Join("\n\n", Pages.Select(p => p.Text));
        }

        var sb = new StringBuilder();
        foreach (var page in Pages)
        {
            if (sb.Length > 0)
            {
                sb.Append("\n\n");
            }

            sb.Append("[Page ").Append(page.PageNumber).Append("]\n").Append(page.Text);
        }

        return sb.ToString();
    }
}
