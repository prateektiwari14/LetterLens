import { Button } from "@/components/ui/Button";
import type { ApiError } from "@/types/apiErrors";
import { AlertCircle } from "lucide-react";
import type { ReactNode } from "react";

export function ErrorMessage({
  title,
  message,
  error,
  onRetry,
  onDismiss,
  children,
}: {
  title?: string;
  message?: string;
  error?: ApiError | null;
  onRetry?: () => void;
  onDismiss?: () => void;
  children?: ReactNode;
}) {
  return (
    <div role="alert" className="ll-fade-in rounded-2xl border border-red-200 bg-red-50 p-5 text-red-900">
      <div className="flex gap-3">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold">{title ?? error?.title ?? "Something went wrong"}</h2>
          <p className="mt-1 text-sm">{message ?? error?.message}</p>
          {error?.traceId && <p className="mt-2 text-xs text-red-800/80">Reference: {error.traceId}</p>}
          {children}
          {(onRetry || onDismiss) && (
            <div className="mt-4 flex flex-wrap gap-2">
              {onRetry && <Button size="sm" onClick={onRetry}>Try again</Button>}
              {onDismiss && <Button size="sm" variant="secondary" onClick={onDismiss}>Dismiss</Button>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
