namespace LetterLens.Api.Models.Responses;

public sealed record ApiErrorResponse(ApiError Error);

public sealed record ApiError(string Code, string Message, string? TraceId);
