"use client";

import { Button } from "@/components/ui/Button";
import { MAX_FILE_BYTES } from "@/lib/configuration";
import { cn } from "@/lib/utils";
import { formatBytes, validateFile } from "@/lib/validation";
import { FileText, UploadCloud, X } from "lucide-react";
import { useId, useRef, useState } from "react";

export function DocumentUpload({
  file,
  onChange,
  disabled,
  externalError,
}: {
  file: File | null;
  onChange: (file: File | null) => void;
  disabled?: boolean;
  externalError?: string | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const errorId = useId();
  const error = localError ?? externalError ?? null;

  const accept = (files: FileList | null) => {
    const picked = files?.[0];
    if (!picked) return;
    const problem = validateFile(picked);
    setLocalError(problem);
    if (!problem) onChange(picked);
  };

  if (file && !localError) {
    return (
      <div>
        <div className="flex items-center gap-4 rounded-xl border border-border bg-slate-50 p-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-primary" aria-hidden="true">
            <FileText className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{file.name}</p>
            <p className="text-sm text-muted">{formatBytes(file.size)} · PDF</p>
          </div>
          <Button variant="secondary" size="sm" disabled={disabled} onClick={() => onChange(null)} aria-label={`Remove ${file.name}`}>
            <X className="h-4 w-4" aria-hidden="true" />
            Remove
          </Button>
        </div>
        {externalError && <p role="alert" className="mt-2 text-sm text-danger">{externalError}</p>}
      </div>
    );
  }

  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); if (!disabled) setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled) accept(e.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center rounded-xl border-2 border-dashed px-4 py-10 text-center transition-colors",
          dragging ? "border-accent bg-teal-50" : "border-slate-300 bg-slate-50/60",
          error && "border-red-300",
        )}
      >
        <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-primary" aria-hidden="true">
          <UploadCloud className="h-6 w-6" />
        </span>
        <p className="font-medium">Drag and drop your PDF here</p>
        <p className="mt-1 text-sm text-muted">or</p>
        <Button className="mt-2" variant="secondary" disabled={disabled} onClick={() => inputRef.current?.click()}>
          Browse files
        </Button>
        <p className="mt-3 text-xs text-muted">PDF only, up to {formatBytes(MAX_FILE_BYTES)}</p>
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          tabIndex={-1}
          aria-label="Choose a PDF file"
          aria-describedby={error ? errorId : undefined}
          onChange={(e) => { accept(e.target.files); e.target.value = ""; }}
        />
      </div>
      {error && <p id={errorId} role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}
