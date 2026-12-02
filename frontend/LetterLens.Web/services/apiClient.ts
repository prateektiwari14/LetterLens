import { API_BASE_URL } from "@/lib/configuration";
import { ApiError } from "@/types/apiErrors";

interface BackendErrorBody {
  error?: { code?: string; message?: string; traceId?: string | null };
}

const STATUS_MESSAGES: Record<number, { kind: ApiError["kind"]; title: string; message: string }> = {
  400: { kind: "validation", title: "We couldn't use that input", message: "The request was not valid. Please check your document and try again." },
  413: { kind: "too-large", title: "Document is too large", message: "The document exceeds the size limit. Try a smaller file or paste a shorter text." },
  415: { kind: "unsupported", title: "Unsupported file type", message: "Please upload a PDF, JPG, PNG or TIFF file, or paste the text." },
  422: { kind: "unprocessable", title: "We couldn't read this document", message: "No readable text was found. Try a clearer scan or photo, or paste the text instead." },
  429: { kind: "rate-limit", title: "Too many requests", message: "The AI service is busy. Please wait a moment and try again." },
  500: { kind: "server", title: "Something went wrong", message: "An unexpected error occurred on the server. Please try again." },
  502: { kind: "ai-unavailable", title: "AI service problem", message: "The AI service returned an unusable answer. Please try again." },
  503: { kind: "ai-unavailable", title: "AI service unavailable", message: "The AI service is temporarily unavailable. Please try again shortly." },
  504: { kind: "timeout", title: "The analysis timed out", message: "The AI service took too long to respond. Please try again." },
};

const REQUEST_TIMEOUT_MS = 180_000;

export async function postForm<T>(path: string, body: FormData, signal: AbortSignal): Promise<T> {
  // No Content-Type header: the browser sets the multipart boundary.
  return send<T>(path, { method: "POST", body }, signal);
}

export async function postJson<T>(path: string, body: unknown, signal: AbortSignal): Promise<T> {
  return send<T>(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }, signal);
}

async function send<T>(path: string, init: RequestInit, signal: AbortSignal): Promise<T> {
  const controller = new AbortController();
  let timedOut = false;
  const onAbort = () => controller.abort();
  if (signal.aborted) controller.abort();
  else signal.addEventListener("abort", onAbort, { once: true });
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  try {
    return await sendOnce<T>(path, init, controller.signal);
  } catch (err) {
    if (timedOut && err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError({ ...TIMEOUT_ERROR });
    }
    throw err;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", onAbort);
  }
}

const TIMEOUT_ERROR = {
  kind: "timeout" as const,
  title: "The request timed out",
  message: "LetterLens took too long to respond. Please try again, or use a smaller document.",
};

async function sendOnce<T>(path: string, init: RequestInit, signal: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...init, signal });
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
