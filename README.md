# LetterLens

[![.NET](https://github.com/prateektiwari14/LetterLens/actions/workflows/BuildPipeline.yml/badge.svg?branch=master)](https://github.com/prateektiwari14/LetterLens/actions/workflows/BuildPipeline.yml)

**Understand your documents. Know what to do next.**

LetterLens explains official documents (government, insurance, bank, rental, tax and employment letters) in plain language. Upload a PDF or paste text, pick an output language, and LetterLens returns a structured explanation: what the document is, what it means for you, what you must do, by when, and how to respond.

![LetterLens workspace](docs/images/letterlens-workspace.png)

## Key capabilities

- **Plain-language explanation** with a short summary, document type, sender and original language.
- **Important dates and deadlines** with the supporting evidence quoted from the document.
- **Action items** with priority, and the **consequences** of not acting.
- **Suggested next step and suggested response**, plus a list of **uncertainties** the AI could not resolve.
- **Six output languages:** English, Dutch, German, French, Spanish and Hindi.
- **PDF upload (drag and drop) or pasted text**, with client and server validation.
- **Copy, print and download** of the results.
- **Privacy-minded:** no database, no stored documents, results live only in the browser tab's memory.
- **Safe by design:** prompt-injection rules, validated AI output, consistent error envelope, no document content in logs.

## Architecture

```
Browser --> Next.js frontend (:3000) --/api/* rewrite--> ASP.NET Core API (:5237) --> Azure AI Foundry (GPT model)
```

| Part | Technology |
|---|---|
| Frontend (`frontend/LetterLens.Web`) | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Lucide icons |
| Backend (`LetterLens.Api`) | ASP.NET Core Web API on .NET 10, PdfPig for text extraction, Swagger |
| AI | Azure AI Foundry / Azure OpenAI (GPT-4.1 mini or compatible) |
| Tests (`LetterLens.Api.Tests`) | xUnit (no Azure calls) |

## Repository layout

```
LetterLens.slnx
LetterLens.Api/            Controllers, Services, Prompts, Middleware, Models, Configuration, Exceptions
LetterLens.Api.Tests/      xUnit tests
frontend/LetterLens.Web/   Next.js app: app/, components/, hooks/, lib/, services/, types/, public/
docs/images/               README screenshots
```

### Backend structure

- `Controllers/`: thin HTTP layer (`AnalysisController`, `HealthController`).
- `Services/`: `DocumentAnalysisService` (orchestration), `DocumentTextExtractor` (PdfPig), `AzureFoundryClient` (HTTP, retries), `AnalysisRequestValidator`, `AnalysisResultParser`.
- `Prompts/DocumentAnalysisPrompt`: system and user prompts, including prompt-injection rules.
- `Middleware/ExceptionHandlingMiddleware`: consistent `{ "error": { code, message, traceId } }` responses.

### Frontend structure

- `app/`: routes (`/` workspace and results, `/help`).
- `components/`: upload, text input, language selector, result sections and dialogs; primitives in `components/ui`.
- `hooks/useAnalysis.tsx`: input, language, status and result held in React memory only.
- `services/`: `apiClient.ts` (fetch and error mapping) and `analysisApi.ts` (request building and defensive response adaptation).
- `types/`: TypeScript mirrors of the backend DTOs. `lib/`: configuration, validation and report formatting.

## Getting started

### Prerequisites

- .NET 10 SDK
- Node.js 20 or later
- An Azure AI Foundry / Azure OpenAI resource with a deployed model, its endpoint and an API key

### 1. Configure the backend

The API fails at startup if `Endpoint`, `DeploymentName` or `ApiKey` is missing.

| Key | Description |
|---|---|
| `AzureAI:Endpoint` | Resource base URL, e.g. `https://<resource>.openai.azure.com` (no path) |
| `AzureAI:DeploymentName` | Name of your model deployment |
| `AzureAI:ApiKey` | API key (never commit) |
| `AzureAI:ApiVersion` | Empty = OpenAI-compatible v1 endpoint (`{endpoint}/openai/v1/chat/completions`, deployment name sent as `model`). Set a value to use `{endpoint}/openai/deployments/{deployment}/chat/completions?api-version=...` instead. |
| `AzureAI:Temperature` | Optional. Leave unset for reasoning models (custom values are rejected). Set e.g. `0.1` for GPT-4.1 mini. |

Timeout, retry and output-token settings are also available under `AzureAI` (see `LetterLens.Api/Configuration`). `MaxOutputTokens` is sent as `max_completion_tokens`; reasoning tokens count toward it.

```powershell
cd LetterLens.Api
dotnet user-secrets set "AzureAI:Endpoint" "https://<resource>.openai.azure.com"
dotnet user-secrets set "AzureAI:DeploymentName" "<deployment>"
dotnet user-secrets set "AzureAI:ApiKey" "YOUR_KEY"
```

Environment variables also work: `AzureAI__Endpoint`, `AzureAI__DeploymentName`, `AzureAI__ApiKey`.

### 2. Run both apps

Use two terminals.

```powershell
# Terminal 1: backend (http://localhost:5237, Swagger at /swagger)
cd LetterLens.Api
dotnet run --launch-profile http

# Terminal 2: frontend (http://localhost:3000)
cd frontend/LetterLens.Web
copy .env.example .env.local
npm install
npm run dev
```

Open http://localhost:3000.

### Frontend environment variables

Set in `frontend/LetterLens.Web/.env.local` (see `.env.example`).

| Variable | Default | Purpose |
|---|---|---|
| `BACKEND_URL` | `http://localhost:5237` | Where the Next.js server forwards `/api/*` |
| `NEXT_PUBLIC_API_BASE_URL` | empty | Optional direct browser-to-API URL (requires CORS on the backend) |

The browser calls the Next.js server at `/api/analysis`, which forwards to the .NET API via a rewrite in `next.config.ts`, so no CORS configuration is needed.

## Build and test

```powershell
# Backend
dotnet restore
dotnet build
dotnet test

# Frontend (from frontend/LetterLens.Web)
npm run lint
npx tsc --noEmit
npm run build
```

## API reference

### `POST /api/analysis`

`multipart/form-data` fields:

| Field | Required | Description |
|---|---|---|
| `outputLanguage` | yes | `en`, `nl`, `de`, `fr`, `es` or `hi` |
| `file` | one of | PDF file |
| `text` | one of | Pasted document text |

If both `file` and `text` are sent, **the file takes precedence**.

```powershell
curl -X POST http://localhost:5237/api/analysis -F "outputLanguage=en" -F "file=@letter.pdf;type=application/pdf"
curl -X POST http://localhost:5237/api/analysis -F "outputLanguage=nl" -F "text=Geachte heer, u moet voor 1 maart 2025 betalen..."
```

The response contains document type, sender, original language, summary, important dates, action items, consequences, suggested next step and response, and uncertainties.

### Health

- `GET /api/health`: liveness.
- `GET /api/health/ai`: whether the Azure endpoint answers (no credentials or configuration returned).

### Status codes

| Code | Meaning |
|---|---|
| 200 | Success |
| 400 | Invalid request |
| 413 | Payload too large |
| 415 | Not a PDF |
| 422 | Unreadable, scanned or encrypted PDF |
| 429 | Rate limited |
| 500 | Unexpected error |
| 502 | Invalid AI response |
| 503 | AI unavailable (including rejected credentials) |
| 504 | AI timeout |

Errors use the envelope `{ "error": { "code", "message", "traceId" } }`.

## Limits

- PDF only, maximum 10 MB.
- Maximum 90,000 characters of text (never silently truncated).
- Scanned or image-only PDFs are rejected: OCR is not supported.
- Encrypted or malformed PDFs are rejected.
- Only API-key authentication is implemented (isolated in `AzureFoundryClient.ApplyAuthentication` for a later Entra ID switch).

## Privacy and security

- **Document content is sent to Azure AI Foundry** for processing. Review your Azure data-processing terms before use.
- Nothing is persisted: no database, no files. Document text, prompts and model responses are never logged (only counts, durations and status codes).
- The frontend keeps results in memory only; closing or resetting the tab clears them.
- The API key stays server-side. Use HTTPS when deployed.
- Document text is untrusted: the prompt treats it as data and AI output is validated before returning. Frontends must treat AI output as plain text and never render it as HTML.
- AI explanations are not legal, financial, medical or tax advice.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Backend exits at startup | Set the `AzureAI` user-secrets or environment variables |
| Frontend shows network or 502 errors | Make sure the API is running and `BACKEND_URL` is correct |
| Port 3000 in use | `npm run dev -- -p 3100` |
| UI has no styling | Run `npm install`; the build needs `tailwindcss` and `@tailwindcss/postcss` with `postcss.config.mjs` |
| 422 on a PDF | The PDF is scanned, encrypted or has no extractable text; paste the text instead |

## License

See [LICENSE.txt](LICENSE.txt).
