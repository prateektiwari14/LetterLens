using System.Text.Json;
using System.Text.Json.Serialization;
using LetterLens.Api.Exceptions;

namespace LetterLens.Api.Services;

internal static class ModelJson
{
    public static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web)
    {
        NumberHandling = JsonNumberHandling.AllowReadingFromString,
    };

    public static T Deserialize<T>(string json) where T : class
    {
        try
        {
            return JsonSerializer.Deserialize<T>(json, Options) ?? throw Invalid(null);
        }
        catch (JsonException ex)
        {
            throw Invalid(ex);
        }
    }

    public static DocumentProcessingException Invalid(Exception? inner) =>
        new("AI_INVALID_RESPONSE", "The AI service returned an invalid response.", StatusCodes.Status502BadGateway, inner);
}
