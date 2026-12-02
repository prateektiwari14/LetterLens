using LetterLens.Api.Models.Requests;
using LetterLens.Api.Models.Responses;

namespace LetterLens.Api.Services.Interfaces;

/// <summary>Stateless document Q&amp;A. Nothing is stored; the caller supplies the document text and history each time.</summary>
public interface IDocumentQuestionAnsweringService
{
    Task<AskQuestionResponse> AskAsync(AskQuestionRequest request, CancellationToken cancellationToken);
}

/// <summary>Compares two or three documents supplied by the caller. Nothing is stored.</summary>
public interface IDocumentComparisonService
{
    Task<ComparisonResult> CompareAsync(CompareDocumentsRequest request, CancellationToken cancellationToken);
}
