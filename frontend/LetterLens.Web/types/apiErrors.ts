export type ApiErrorKind =
  | "validation"
  | "too-large"
  | "unsupported"
  | "unprocessable"
  | "rate-limit"
  | "ai-unavailable"
  | "timeout"
  | "server"
  | "backend-unavailable"
  | "network"
  | "unexpected-response";

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;
  readonly code: string | null;
  readonly traceId: string | null;
  readonly title: string;

  constructor(init: {
    kind: ApiErrorKind;
    title: string;
    message: string;
    status?: number | null;
    code?: string | null;
    traceId?: string | null;
  }) {
    super(init.message);
    this.name = "ApiError";
    this.kind = init.kind;
    this.title = init.title;
    this.status = init.status ?? null;
    this.code = init.code ?? null;
    this.traceId = init.traceId ?? null;
  }
}
