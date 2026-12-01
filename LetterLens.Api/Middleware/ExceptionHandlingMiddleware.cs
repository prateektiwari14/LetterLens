using System.Text.Json;
using LetterLens.Api.Exceptions;
using LetterLens.Api.Models.Responses;

namespace LetterLens.Api.Middleware;

public sealed class ExceptionHandlingMiddleware(RequestDelegate next, ILogger<ExceptionHandlingMiddleware> logger)
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await next(context);
        }
        catch (OperationCanceledException) when (context.RequestAborted.IsCancellationRequested)
        {
            logger.LogInformation("Request cancelled by client");
        }
        catch (Exception ex)
        {
            var (status, code, message) = Map(ex);
            if (status >= 500 && ex is not DocumentProcessingException)
            {
                logger.LogError(ex, "Unhandled exception ({ExceptionType})", ex.GetType().Name);
            }
            else
            {
                logger.LogWarning("Request failed: {ErrorCode} ({StatusCode})", code, status);
            }

            if (context.Response.HasStarted)
            {
                throw;
            }

            context.Response.Clear();
            context.Response.StatusCode = status;
            context.Response.ContentType = "application/json";
            var body = new ApiErrorResponse(new ApiError(code, message, context.TraceIdentifier));
            await context.Response.WriteAsync(JsonSerializer.Serialize(body, JsonOptions));
        }
    }

    internal static (int Status, string Code, string Message) Map(Exception ex) => ex switch
    {
        DocumentProcessingException d => (d.StatusCode, d.Code, d.Message),
        BadHttpRequestException { StatusCode: StatusCodes.Status413PayloadTooLarge } =>
            (StatusCodes.Status413PayloadTooLarge, "REQUEST_TOO_LARGE", "The request is too large."),
        BadHttpRequestException or InvalidDataException =>
            (StatusCodes.Status400BadRequest, "INVALID_REQUEST", "The request is malformed."),
        _ => (StatusCodes.Status500InternalServerError, "INTERNAL_ERROR", "An unexpected error occurred."),
    };
}
