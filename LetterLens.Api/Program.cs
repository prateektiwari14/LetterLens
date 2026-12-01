using LetterLens.Api.Configuration;
using LetterLens.Api.Middleware;
using LetterLens.Api.Services;
using LetterLens.Api.Services.Interfaces;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.Extensions.Options;

var builder = WebApplication.CreateBuilder(args);

const long MaxRequestBytes = 11 * 1024 * 1024;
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

builder.Services.AddHttpClient<ILanguageModelClient, AzureFoundryClient>((sp, client) =>
{
    var options = sp.GetRequiredService<IOptions<AzureAIOptions>>().Value;
    client.Timeout = TimeSpan.FromSeconds(options.TimeoutSeconds);
});
builder.Services.AddSingleton<IDocumentTextExtractor, DocumentTextExtractor>();
builder.Services.AddScoped<IDocumentAnalysisService, DocumentAnalysisService>();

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
