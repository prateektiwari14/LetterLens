using LetterLens.Api.Models.Requests;
using LetterLens.Api.Models.Responses;

namespace LetterLens.Api.Services.Interfaces;

public interface IDocumentAnalysisService
{
    Task<AnalysisResult> AnalyzeAsync(AnalysisRequest request, CancellationToken cancellationToken);
}
