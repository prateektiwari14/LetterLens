import { API_BASE_URL } from "@/lib/configuration";
import { ApiError } from "@/types/apiErrors";

interface BackendErrorBody {
  error?: { code?: string; message?: string; traceId?: string | null };
}

const STATUS_MESSAGES: Record<number, { kind: ApiError["kind"]; title: string; message: string }> = {
  400: { kind: "validation", title: "We couldn't use that input", message: "The request was not valid. Please check your document and try again." },
  413: { kind: "too-large", title: "Document is too large", message: "The document exceeds the size limit. Try a smaller PDF or paste a shorter text." },
  415: { kind: "unsupported", title: "Unsupported file type", message: "Only PDF files are supported." },
  422: { kind: "unprocessable", title: "We couldn't read this document", message: "No readable text was found. Scanned images are not supported yet; try pasting the text instead." },
  429: { kind: "rate-limit", title: "Too many requests", message: "The AI service is busy. Please wait a moment and try again." },
  500: { kind: "server", title: "Something went wrong", message: "An unexpected error occurred on the server. Please try again." },
  502: { kind: "ai-unavailable", title: "AI service problem", message: "The AI service returned an unusable answer. Please try again." },
  503: { kind: "ai-unavailable", title: "AI service unavailable", message: "The AI service is temporarily unavailable. Please try again shortly." },
  504: { kind: "timeout", title: "The analysis timed out", message: "The AI service took too long to respond. Please try again." },
};

export async function postForm<T>(path: string, body: FormData, signal: AbortSignal): Promise<T> {
  let response: Response;
  try {
    // No Content-Type header: the browser sets the multipart boundary.
    response = await fetch(`${API_BASE_URL}${path}`, { method: "POST", body, signal });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new ApiError({
      kind: "network",
      title: "Connection problem",
      message: "We couldn't reach LetterLens. Check your internet connection and make sure the backend is running.",
    });
  }

  if (!response.ok) throw await toApiError(response);

  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiError({
      kind: "unexpected-response",
      title: "Unexpected response",
      message: "The server sent a response we couldn't understand. Please try again.",
      status: response.status,
    });
  }
}

async function toApiError(response: Response): Promise<ApiError> {
  let parsed: BackendErrorBody | null = null;
  try {
    parsed = (await response.json()) as BackendErrorBody;
  } catch {
    parsed = null;
  }

  const known = STATUS_MESSAGES[response.status];
  const backendMessage = parsed?.error?.message;

  // A proxy failure (backend down) arrives as a 500/502/504 without our error envelope.
  if (!parsed?.error && [500, 502, 503, 504].includes(response.status)) {
    return new ApiError({
      kind: "backend-unavailable",
      title: "LetterLens service unavailable",
      message: "The LetterLens backend isn't responding. Make sure it is running and try again.",
      status: response.status,
    });
  }

  return new ApiError({
    kind: known?.kind ?? "server",
    title: known?.title ?? "Something went wrong",
    message: backendMessage ?? known?.message ?? "An unexpected error occurred. Please try again.",
    status: response.status,
    code: parsed?.error?.code ?? null,
    traceId: parsed?.error?.traceId ?? null,
  });
}
