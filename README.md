# LetterLens Backend

[![.NET](https://github.com/prateektiwari14/LetterLens/actions/workflows/BuildPipeline.yml/badge.svg?branch=master)](https://github.com/prateektiwari14/LetterLens/actions/workflows/BuildPipeline.yml)

LetterLens explains official documents (government, insurance, bank, rental, tax, employment letters) in plain language. A user uploads a PDF or pastes text; an Azure AI Foundry GPT-4.1 mini deployment returns a structured explanation: document type, sender, original language, summary, dates, actions, consequences, suggested next step and response, and uncertainties. Output languages: English (`en`), Dutch (`nl`), German (`de`), French (`fr`), Spanish (`es`), Hindi (`hi`).

## Architecture

ASP.NET Core Web API (.NET 10), no database.

- `Controllers/` thin HTTP layer (`AnalysisController`, `HealthController`).
- `Services/` `DocumentAnalysisService` (orchestration), `DocumentTextExtractor` (PdfPig), `AzureFoundryClient` (HTTP, retries), `AnalysisRequestValidator`, `AnalysisResultParser`.
- `Prompts/DocumentAnalysisPrompt` system/user prompts, including prompt-injection rules.
- `Middleware/ExceptionHandlingMiddleware` consistent `{ "error": { code, message, traceId } }` responses.
- `LetterLens.Api.Tests/` xUnit tests (no Azure calls).

## Prerequisites

- .NET 10 SDK
- An Azure AI Foundry / Azure OpenAI resource with a GPT-4.1 mini deployment, its endpoint and API key.

## Configuration

| Key | Description |
|---|---|
| `AzureAI:Endpoint` | Resource base URL, e.g. `https://<resource>.openai.azure.com` (no path) |
| `AzureAI:DeploymentName` | Name of your GPT-4.1 mini deployment |
| `AzureAI:ApiKey` | API key (never commit) |
| `AzureAI:ApiVersion` | Empty = OpenAI-compatible v1 endpoint (`{endpoint}/openai/v1/chat/completions`, deployment name sent as `model`). Set a value to use `{endpoint}/openai/deployments/{deployment}/chat/completions?api-version=...` instead. |
(defaults 60, 2, 8000). `MaxOutputTokens` is sent as `max_completion_tokens`; reasoning tokens count toward it. |
| `AzureAI:Temperature` | Optional. Leave unset for reasoning models such as gpt-5.4-mini (custom values are rejected). Set e.g. `0.1` for GPT-4.1 mini. |

The app fails at startup if Endpoint, DeploymentName or ApiKey is missing. Confirm that your deployment supports the chosen endpoint style.

```powershell
cd LetterLens.Api
dotnet user-secrets set "AzureAI:Endpoint" "https://<resource>.openai.azure.com"
dotnet user-secrets set "AzureAI:DeploymentName" "<deployment>"
dotnet user-secrets set "AzureAI:ApiKey" "YOUR_KEY"
```

Environment variables also work: `AzureAI__Endpoint`, `AzureAI__DeploymentName`, `AzureAI__ApiKey`.

## Run and test

```powershell
dotnet restore
dotnet build
dotnet test
dotnet run --project LetterLens.Api
```

Swagger UI is available in Development at `/swagger`.

## API

`POST /api/analysis` (multipart/form-data): `outputLanguage` (required), plus `file` (PDF) or `text`. If both are sent, **the file takes precedence** and the text is ignored.

```powershell
curl -X POST https://localhost:7229/api/analysis -F "outputLanguage=en" -F "file=@letter.pdf;type=application/pdf"
curl -X POST https://localhost:7229/api/analysis -F "outputLanguage=nl" -F "text=Geachte heer, u moet voor 1 maart 2025 betalen..."
```

`GET /api/health` liveness. `GET /api/health/ai` reports whether the Azure endpoint answers (no credentials or configuration are returned).

Status codes: 200, 400 invalid request, 413 too large, 415 not a PDF, 422 unreadable/scanned/encrypted PDF, 429 rate limited, 502 invalid AI response, 503 AI unavailable (including rejected credentials), 504 AI timeout, 500 unexpected.

## Limits

- PDF only, max 10 MB; max 90,000 characters (never silently truncated).
- Scanned/image-only PDFs are rejected: OCR is not supported.
- Encrypted or malformed PDFs are rejected.
- Only API-key authentication is implemented (isolated in `AzureFoundryClient.ApplyAuthentication` for a later Entra ID switch).

## Privacy and security

- **Document content is sent to Azure AI Foundry** for processing. Review your Azure data-processing terms before use.
- Nothing is persisted: no database, no files, and document text, prompts and model responses are never logged (only counts, durations and status codes).
- The API key stays server-side. Use HTTPS when deployed.
- Document text is untrusted: the prompt treats it as data, and AI output is validated before returning. Frontends must treat AI output as plain text and never render it as HTML.
- AI explanations are not legal, financial, medical or tax advice.
