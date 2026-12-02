using LetterLens.Api.Configuration;
using LetterLens.Api.Middleware;
using LetterLens.Api.Services;
using LetterLens.Api.Services.Interfaces;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.Extensions.Options;

var builder = WebApplication.CreateBuilder(args);

var processingLimits = builder.Configuration.GetSection(DocumentProcessingOptions.SectionName).Get<DocumentProcessingOptions>() ?? new DocumentProcessingOptions();
var MaxRequestBytes = processingLimits.MaxFileBytes + 1024 * 1024;
builder.WebHost.ConfigureKestrel(o => o.Limits.MaxRequestBodySize = MaxRequestBytes);
builder.Services.Configure<FormOptions>(o => o.MultipartBodyLengthLimit = MaxRequestBytes);

builder.Services.AddControllers()
    .ConfigureApiBehaviorOptions(o => o.SuppressModelStateInvalidFilter = true);
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

builder.Services.AddSingleton<IValidateOptions<AzureAIOptions>, AzureAIOptionsValidator>();
builder.Services.AddOptions<AzureAIOptions>()
    .Bind(builder.Configuration.GetSection(AzureAIOptions.SectionName))
    .ValidateOnStart();

builder.Services.AddSingleton<IValidateOptions<DocumentProcessingOptions>, DocumentProcessingOptionsValidator>();
builder.Services.AddOptions<DocumentProcessingOptions>()
    .Bind(builder.Configuration.GetSection(DocumentProcessingOptions.SectionName))
    .ValidateOnStart();

builder.Services.AddSingleton<IValidateOptions<DocumentInteractionOptions>, DocumentInteractionOptionsValidator>();
builder.Services.AddOptions<DocumentInteractionOptions>()
    .Bind(builder.Configuration.GetSection(DocumentInteractionOptions.SectionName))
    .ValidateOnStart();

builder.Services.AddSingleton<IValidateOptions<DocumentIntelligenceOptions>, DocumentIntelligenceOptionsValidator>();
builder.Services.AddOptions<DocumentIntelligenceOptions>()
    .Bind(builder.Configuration.GetSection(DocumentIntelligenceOptions.SectionName))
    .ValidateOnStart();

builder.Services.AddHttpClient<IOcrClient, DocumentIntelligenceOcrClient>(client =>
    client.Timeout = Timeout.InfiniteTimeSpan);

builder.Services.AddHttpClient<ILanguageModelClient, AzureFoundryClient>((sp, client) =>
{
    var options = sp.GetRequiredService<IOptions<AzureAIOptions>>().Value;
    client.Timeout = TimeSpan.FromSeconds(options.TimeoutSeconds);
});
builder.Services.AddSingleton<IDocumentTextExtractor, DocumentTextExtractor>();
builder.Services.AddScoped<IDocumentAnalysisService, DocumentAnalysisService>();
builder.Services.AddScoped<IDocumentQuestionAnsweringService, DocumentQuestionAnsweringService>();
builder.Services.AddScoped<IDocumentComparisonService, DocumentComparisonService>();

var app = builder.Build();

app.UseMiddleware<ExceptionHandlingMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}
else
{
    app.UseHttpsRedirection();
}

app.MapControllers();

app.Run();

public partial class Program;
