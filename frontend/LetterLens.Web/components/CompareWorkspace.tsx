"use client";

import { ExtractionNotice } from "@/components/ExtractionNotice";
import { ErrorMessage } from "@/components/ErrorMessage";
import { LanguageSelector } from "@/components/LanguageSelector";
import { PrivacyNotice } from "@/components/PrivacyNotice";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { MAX_DOCUMENTS, MIN_DOCUMENTS, useCompare, type CompareDocument } from "@/hooks/useCompare";
import { FILE_ACCEPT, MAX_FILE_BYTES, SUPPORTED_FORMATS_LABEL } from "@/lib/configuration";
import { cn } from "@/lib/utils";
import { detectFileType, formatBytes } from "@/lib/validation";
import { AlertCircle, CheckCircle2, FileImage, FileText, Loader2, ScanText, Trash2, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";

function StatusBadge({ doc }: { doc: CompareDocument }) {
  if (doc.status === "processing") {
    return (
      <Badge tone="info">
        <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
        Reading document…
      </Badge>
    );
  }
  if (doc.status === "error") {
    return (
      <Badge tone="danger">
        <AlertCircle className="h-3 w-3" aria-hidden="true" />
        Could not be read
      </Badge>
    );
  }
  return (
    <Badge tone="success">
      <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
      Ready to compare
    </Badge>
  );
}

function DocumentRow({ doc, index }: { doc: CompareDocument; index: number }) {
  const { replaceFile, removeFile } = useCompare();
  const inputRef = useRef<HTMLInputElement>(null);
  const type = detectFileType(doc.file);
  const Icon = type?.isImage ? FileImage : FileText;
  const extraction = doc.extracted?.extraction ?? null;
  const usedOcr = extraction?.method === "OCR" || extraction?.method === "Mixed";

  return (
    <li className="rounded-xl border border-border bg-white p-4">
      <div className="flex flex-wrap items-center gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-primary" aria-hidden="true">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">
            <span className="mr-2 text-muted">{index + 1}.</span>
            {doc.file.name}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            <span>{formatBytes(doc.file.size)}</span>
            <span>{type?.label ?? "File"}</span>
            {extraction && extraction.pageCount > 0 && <span>{extraction.pageCount} {extraction.pageCount === 1 ? "page" : "pages"}</span>}
            {usedOcr && <Badge tone="info">OCR applied</Badge>}
            <StatusBadge doc={doc} />
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" onClick={() => inputRef.current?.click()} aria-label={`Replace ${doc.file.name}`}>
            Replace
          </Button>
          <Button variant="secondary" size="sm" onClick={() => removeFile(doc.id)} aria-label={`Remove ${doc.file.name}`}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Remove
          </Button>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={FILE_ACCEPT}
          className="sr-only"
          tabIndex={-1}
          aria-label={`Choose a replacement for ${doc.file.name}`}
          onChange={(e) => {
            const picked = e.target.files?.[0];
            if (picked) replaceFile(doc.id, picked);
            e.target.value = "";
          }}
        />
      </div>
      {doc.error && <p role="alert" className="mt-3 text-sm text-danger">{doc.error}</p>}
      {doc.status === "ready" && extraction && (extraction.pages.some((p) => p.lowConfidence) || extraction.warnings.length > 0) && (
        <div className="mt-3"><ExtractionNotice extraction={extraction} /></div>
      )}
    </li>
  );
}

export function CompareWorkspace() {
  const { docs, readyCount, canCompare, language, status, error, notice, setLanguage, addFiles, compare, clear } = useCompare();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const comparing = status === "comparing";
  const processing = docs.some((d) => d.status === "processing");

  let hint: string | null = null;
  if (docs.length < MIN_DOCUMENTS) hint = `Add at least ${MIN_DOCUMENTS} documents to compare.`;
  else if (processing) hint = "Waiting for all documents to be read…";
  else if (readyCount < MIN_DOCUMENTS) hint = "At least two documents must be read successfully. Replace or remove the ones that failed.";
  else if (readyCount < docs.length) hint = "Documents that could not be read are not included. Remove or replace them to compare all documents.";

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-primary sm:text-4xl">Compare documents</h1>
        <p className="mt-3 text-base text-muted sm:text-lg">
          Upload two or three documents. LetterLens extracts the text of each one &mdash; using OCR for scans and images &mdash; and then compares their content.
          Documents are identified by their file names, and no document is assumed to be newer than another.
        </p>
      </div>

      <Card className="ll-fade-in space-y-5">
        {docs.length > 0 && (
          <ul className="space-y-3" aria-label="Documents to compare">
            {docs.map((d, i) => <DocumentRow key={d.id} doc={d} index={i} />)}
          </ul>
        )}

        {docs.length < MAX_DOCUMENTS && (
          <div
            onDragOver={(e) => { e.preventDefault(); if (!comparing) setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              if (!comparing) addFiles(Array.from(e.dataTransfer.files));
            }}
            className={cn(
              "flex flex-col items-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors",
              dragging ? "border-accent bg-teal-50" : "border-slate-300 bg-slate-50/60",
            )}
          >
            <span className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-primary" aria-hidden="true">
              <UploadCloud className="h-6 w-6" />
            </span>
            <p className="font-medium">
              {docs.length === 0 ? "Drag and drop your documents here" : `Add ${docs.length === 1 ? "another document" : "a third document (optional)"}`}
            </p>
            <Button className="mt-3" variant="secondary" disabled={comparing} onClick={() => inputRef.current?.click()}>
              Browse files
            </Button>
            <p className="mt-3 text-xs text-muted">
              {SUPPORTED_FORMATS_LABEL} &middot; up to {formatBytes(MAX_FILE_BYTES)} each &middot; {docs.length}/{MAX_DOCUMENTS} added
            </p>
            <p className="mt-2 flex max-w-md items-start gap-2 text-left text-xs text-muted">
              <ScanText className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
              <span>Scanned PDFs and images are supported. Pasted text isn&rsquo;t available for comparison.</span>
            </p>
            <input
              ref={inputRef}
              type="file"
              multiple
              accept={FILE_ACCEPT}
              className="sr-only"
              tabIndex={-1}
              aria-label="Choose documents to compare"
              onChange={(e) => {
                addFiles(Array.from(e.target.files ?? []));
                e.target.value = "";
              }}
            />
          </div>
        )}

        {notice && <p role="alert" className="text-sm text-danger">{notice}</p>}
        {status === "error" && error && <ErrorMessage error={error} onRetry={canCompare ? () => void compare() : undefined} />}

        <div className="flex flex-col gap-4 border-t border-border pt-5 sm:flex-row sm:items-end sm:justify-between">
          <LanguageSelector value={language} onChange={setLanguage} disabled={comparing} label="Explain the comparison in" />
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <div className="flex gap-2">
              {docs.length > 0 && <Button variant="secondary" className="h-12" disabled={comparing} onClick={clear}>Clear all</Button>}
              <Button size="lg" disabled={!canCompare || comparing} onClick={() => void compare()}>
                {comparing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {comparing ? "Comparing…" : "Compare documents"}
              </Button>
            </div>
            {hint && !comparing && <p className="text-xs text-muted">{hint}</p>}
          </div>
        </div>

        {comparing && (
          <p role="status" className="text-sm text-muted">
            Comparing the extracted content with AI. This can take a little while for longer documents.
          </p>
        )}

        <PrivacyNotice />
      </Card>
    </div>
  );
}
