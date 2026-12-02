# LetterLens

[![.NET](https://github.com/prateektiwari14/LetterLens/actions/workflows/BuildPipeline.yml/badge.svg?branch=master)](https://github.com/prateektiwari14/LetterLens/actions/workflows/BuildPipeline.yml)

**A document intelligence workspace: understand a document, ask it questions, and compare it with others.**

LetterLens helps people make sense of official documents (government, insurance, bank, rental, tax and employment letters, contracts and similar). Upload a PDF, a scan or a photo, or paste text, and LetterLens reads it (using OCR when needed), explains it in plain language and lets you work with it in three ways.

![LetterLens workspace](docs/images/letterlens-workspace.png)

## What you can do

### 1. Understand a document (`/`)

A document-centric explanation, not a to-do list:

1. Document overview (type, sender, recipient, languages, pages)
2. Short summary
3. Detailed plain-language explanation
4. Key information
5. Important dates and deadlines, with the original wording
6. Requests, conditions and obligations (only items marked "Stated requirement" are obligations the document itself states)
7. Potential consequences (stated vs. possible implications)
8. Suggested next step
9. Suggested response (editable draft)
10. Uncertainties the AI could not resolve
11. Supporting evidence with page references

Sections are collapsible and most can be copied. Results can be copied, printed or downloaded. An optional action checklist is available at the end. You can re-run the analysis in another output language.

### 2. Ask your document (`/ask`)

A chat tied to the currently analysed document:

- Document name and context indicator, suggested questions, loading and error states
- The extracted text and recent conversation history are sent with each question (the API is stateless)
- Answers show supporting passages with page numbers when the backend returns them
- A clear notice appears when the document does not contain enough information to answer
- Copy an answer, stop a pending request, clear the conversation
- The conversation resets when the document is cleared or replaced

### 3. Compare documents (`/compare`)

- Upload two or three documents (same formats as above, including scanned PDFs and images). Pasted text is not supported for comparison.
- Each document shows file name, size, format, extraction status, page count, OCR/low-confidence notices, and replace/remove.
- Comparison starts only when at least two documents were read successfully.
- Results: overall summary, common information, key differences (table), added information, information absent from another document, changed amounts and dates, changed conditions and terms, potentially significant differences, uncertainties and supporting evidence.
- Each difference shows the documents involved, page numbers, supporting excerpts and why it may matter. Two documents are shown side by side on desktop; three use a responsive grid.
- Documents are identified by file name. No document is assumed to be newer. Differences are observations between the supplied texts, not confirmed legal changes.

### Across all three

- **Formats:** digital PDF, scanned PDF, JPG/JPEG, PNG, TIF/TIFF; Understand and Ask also accept pasted text.
- **OCR:** Azure AI Document Intelligence reads scans and images; pages that already contain text are not OCR'd. Extraction method, per-page confidence and low-confidence warnings are preserved and shown.
- **Output languages:** English, Dutch, German, French, Spanish and Hindi.
- **Privacy-minded:** no authentication, database, document history, vector store or browser storage. Documents, extracted text, results and chat live in the browser tab's memory only.
- **Safe by design:** prompt-injection rules, validated AI output, consistent error envelope, no document content in logs.

## Architecture

```
Browser --> Next.js frontend (:3000) --/api/* rewrite--> ASP.NET Core API (:5237) --> Azure AI Foundry (GPT model)
																				 \-> Azure AI Document Intelligence (OCR)
```

| Part | Technology |
|---|---|
| Frontend (`frontend/LetterLens.Web`) | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Lucide icons |
| Backend (`LetterLens.Api`) | ASP.NET Core Web API on .NET 10, PdfPig for digital PDF text, Swagger |
| AI | Azure AI Foundry / Azure OpenAI (GPT-4.1 mini or compatible) |
| OCR | Azure AI Document Intelligence (`prebuilt-read`) |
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

- `Controllers/`: `AnalysisController`, `DocumentsController` (ask, compare, extract), `HealthController`.
- `Services/`: `DocumentAnalysisService`, `DocumentQuestionAnsweringService`, `DocumentComparisonService`, `DocumentTextExtractor` (PdfPig), `DocumentIntelligenceOcrClient`, `AzureFoundryClient` (HTTP, retries), validators and result parsers.
- `Prompts/`: analysis, question and comparison prompts, including prompt-injection rules.
- `Middleware/ExceptionHandlingMiddleware`: consistent `{ "error": { code, message, traceId } }` responses.

### Frontend structure

- `app/`: routes `/` (Understand), `/ask`, `/compare`, `/help`.
- `components/`: upload, results sections, chat, comparison workspace/results; primitives in `components/ui`.
- `hooks/`: `useAnalysis` (input, status, result), `useChat` (conversation) and `useCompare` (comparison documents and result), all held in React memory only.
- `services/`: `apiClient.ts` (fetch, timeout and error mapping), `analysisApi.ts`, `documentsApi.ts` (extract, ask, compare) with defensive response adaptation.
- `types/`: TypeScript mirrors of the backend DTOs. `lib/`: configuration, validation and report formatting.

## Getting started

### Prerequisites

- .NET 10 SDK
- Node.js 20 or later
- An Azure AI Foundry / Azure OpenAI resource with a deployed model, its endpoint and an API key
- Optional but needed for scans and images: an Azure AI Document Intelligence resource

### 1. Configure the backend

The API fails at startup if `AzureAI:Endpoint`, `DeploymentName` or `ApiKey` is missing.

| Key | Description |
|---|---|
| `AzureAI:Endpoint` | Resource base URL, e.g. `https://<resource>.openai.azure.com` (no path) |
| `AzureAI:DeploymentName` | Name of your model deployment |
| `AzureAI:ApiKey` | API key (never commit) |
| `AzureAI:ApiVersion` | Empty = OpenAI-compatible v1 endpoint (`{endpoint}/openai/v1/chat/completions`, deployment name sent as `model`). Set a value to use `{endpoint}/openai/deployments/{deployment}/chat/completions?api-version=...` instead. |
| `AzureAI:Temperature` | Optional. Leave unset for reasoning models. Set e.g. `0.1` for GPT-4.1 mini. |

Timeout, retry and output-token settings are also under `AzureAI` (see `LetterLens.Api/Configuration`). `MaxOutputTokens` is sent as `max_completion_tokens`; reasoning tokens count toward it.

```powershell
cd LetterLens.Api
dotnet user-secrets set "AzureAI:Endpoint" "https://<resource>.openai.azure.com"
dotnet user-secrets set "AzureAI:DeploymentName" "<deployment>"
dotnet user-secrets set "AzureAI:ApiKey" "YOUR_KEY"

# OCR (optional)
dotnet user-secrets set "DocumentIntelligence:Endpoint" "https://<resource>.cognitiveservices.azure.com"
dotnet user-secrets set "DocumentIntelligence:ApiKey" "<key>"
```

Environment variables also work, e.g. `AzureAI__Endpoint`, `DocumentIntelligence__ApiKey`. Without OCR configured, pasted text and digital PDFs still work; scanned input returns `OCR_NOT_CONFIGURED` (503).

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

The browser calls the Next.js server at `/api/...`, which forwards to the .NET API via a rewrite in `next.config.ts`, so no CORS configuration is needed. Note that the config uses `output: "export"`; rewrites apply when running `npm run dev`, not in a static export, so a deployed static build needs `NEXT_PUBLIC_API_BASE_URL` plus CORS (or another reverse proxy).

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

All endpoints are stateless; nothing is stored.

### `POST /api/analysis` (multipart/form-data)

| Field | Required | Description |
|---|---|---|
| `outputLanguage` | yes | `en`, `nl`, `de`, `fr`, `es` or `hi` |
| `file` | one of | PDF, JPG, JPEG, PNG, TIF or TIFF |
| `text` | one of | Pasted document text |

If both are sent, **the file takes precedence**.

```powershell
curl -X POST http://localhost:5237/api/analysis -F "outputLanguage=en" -F "file=@letter.pdf;type=application/pdf"
curl -X POST http://localhost:5237/api/analysis -F "outputLanguage=nl" -F "text=Geachte heer, u moet voor 1 maart 2025 betalen..."
```

The response contains document type, sender, recipient, languages, summary, explanation, key information, important dates, conditions and obligations, consequences, suggested next step and response, uncertainties, evidence references, optional action items, `extraction` metadata (method, per-page confidence, warnings) and `documentText` (the extracted text with `[Page N]` markers, for use with ask/compare).

### `POST /api/documents/extract` (multipart/form-data)

Field `file`. Extracts text (digital PDF text or OCR) without AI analysis. Returns `documentName`, `documentText` and `extraction`.

### `POST /api/documents/ask` (JSON)

```json
{
  "documentText": "...",
  "documentName": "letter.pdf",
  "question": "Is there a deadline?",
  "conversationHistory": [{ "role": "user", "content": "..." }, { "role": "assistant", "content": "..." }],
  "outputLanguage": "en"
}
```

Returns `answer`, `sufficientInformation`, `evidenceReferences` (page number and excerpt), `uncertainties`, `outputLanguage` and `disclaimer`. Older history turns are trimmed by the backend.

### `POST /api/documents/compare` (JSON)

```json
{
  "documents": [
	{ "documentName": "a.pdf", "documentText": "...", "extraction": null },
	{ "documentName": "b.pdf", "documentText": "...", "extraction": null }
  ],
  "outputLanguage": "en"
}
```

Two or three documents. Returns `overallSummary`, `comparedReliably`, `reliabilityNote`, `similarities`, `differences` (category, description, documents involved, page numbers, excerpts, basis, significance, `potentiallySignificant`), `potentiallySignificantChanges`, `uncertainties`, `documentNames`, `outputLanguage` and `disclaimer`.

### Health

- `GET /api/health`: liveness.
- `GET /api/health/ai`: whether the Azure endpoint answers (no credentials or configuration returned).

### Status codes

| Code | Meaning |
|---|---|
| 200 | Success |
| 400 | Invalid request |
| 413 | Payload too large (file, text, or comparison input) |
| 415 | Unsupported file type |
| 422 | Unreadable or encrypted document, or no text found |
| 429 | Rate limited |
| 500 | Unexpected error |
| 502 | Invalid AI response |
| 503 | AI or OCR unavailable or not configured |
| 504 | AI timeout |

Errors use the envelope `{ "error": { "code", "message", "traceId" } }`.

## OCR and document processing

Scanned PDFs and images are read with **Azure AI Document Intelligence** (Read model `prebuilt-read`, API version `2024-11-30`).

| Key | Default | Purpose |
|---|---|---|
| `DocumentIntelligence:Endpoint` / `ApiKey` | none | OCR resource and key |
| `DocumentIntelligence:ModelId` | `prebuilt-read` | OCR model |
| `DocumentIntelligence:ApiVersion` | `2024-11-30` | REST API version |
| `DocumentIntelligence:TimeoutSeconds` | 60 | Total OCR time allowed |
| `DocumentIntelligence:PollIntervalMs` | 1000 | Result polling interval |
| `DocumentProcessing:MaxFileBytes` | 10485760 | Maximum upload size |
| `DocumentProcessing:MaxPages` | 20 | Maximum pages per document |
| `DocumentProcessing:MinUsablePageCharacters` | 25 | PDF pages with fewer letters/digits go to OCR |
| `DocumentProcessing:LowConfidenceThreshold` | 0.8 | OCR confidence below this is flagged |

Ask and compare limits live under `DocumentInteraction` (defaults: 90,000 characters per document for ask, 2,000 per question, 10 history turns; for compare 2 to 3 documents, 40,000 characters each and 100,000 combined).

**Flow:** pasted text goes straight to analysis; digital PDF pages use embedded text; only pages lacking usable text are sent to OCR (page order preserved); images go to OCR directly. Per-page method, confidence and low-confidence flags are returned in `extraction` (missing confidence is `null`, never 100%). If OCR fails, no AI call is made. Files are processed in memory; nothing is written to disk.

Supported formats: PDF, JPG, JPEG, PNG, TIF, TIFF. Extension, MIME type and file signature must agree. Encrypted PDFs are rejected.

## Limits

- Maximum 10 MB and 20 pages per document by default (configurable).
- Maximum 90,000 characters of text for analysis and ask; comparison limits as above. Text is never silently truncated; oversized input is rejected with 413.
- Scans and images require Azure AI Document Intelligence to be configured.
- Only API-key authentication is implemented (isolated in `AzureFoundryClient.ApplyAuthentication` for a later Entra ID switch).

## Privacy and security

- **Document content is sent to Azure AI Foundry** for analysis, questions and comparison, and to **Azure AI Document Intelligence** for OCR of scans and images. Review your Azure data-processing terms before use.
- Nothing is persisted: no database, no files, no browser storage. Document text, prompts and model responses are never logged (only counts, durations and status codes).
- The frontend keeps documents, extracted text, results and chat in memory only; closing or resetting the tab clears them.
- API keys stay server-side. Use HTTPS when deployed.
- Document text is untrusted: prompts treat it as data and AI output is validated. The frontend renders AI output as plain text, never as HTML.
- AI output is not legal, financial, medical or tax advice. Comparison differences are observations, not confirmed legal changes.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Backend exits at startup | Set the `AzureAI` user-secrets or environment variables |
| Frontend shows network or 502 errors | Make sure the API is running and `BACKEND_URL` is correct |
| `OCR_NOT_CONFIGURED` for scans or images | Configure `DocumentIntelligence:Endpoint` and `ApiKey` |
| Port 3000 in use | `npm run dev -- -p 3100` |
| UI has no styling | Run `npm install`; the build needs `tailwindcss` and `@tailwindcss/postcss` with `postcss.config.mjs` |
| 422 on a document | It is encrypted or no text could be extracted; try a clearer scan or paste the text |
| 413 on compare or ask | The text exceeds the configured limits; use shorter documents |

## License

See [LICENSE.txt](LICENSE.txt).
