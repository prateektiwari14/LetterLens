import { Badge } from "@/components/ui/Badge";
import type { ExtractionInfo } from "@/types/analysis";
import { AlertTriangle, ScanText } from "lucide-react";

const LOW_CONFIDENCE_MESSAGE =
  "Some parts of this document may not have been read accurately. Please verify names, dates, amounts and reference numbers against the original document.";

export function extractionSummary(e: ExtractionInfo): string {
  switch (e.method) {
    case "OCR":
      return "Scanned document detected \u2013 text extracted using OCR.";
    case "Mixed":
      return "Some pages were read using OCR and others from embedded PDF text.";
    default:
      return "Text was extracted directly from the document.";
  }
}

export function ExtractionNotice({ extraction }: { extraction: ExtractionInfo | null }) {
  if (!extraction) return null;
  const ocrPages = extraction.pages.filter((p) => p.method === "OCR").map((p) => p.pageNumber);
  const lowPages = extraction.pages.filter((p) => p.lowConfidence).map((p) => p.pageNumber);
  const usedOcr = extraction.method === "OCR" || extraction.method === "Mixed";
  const warnings = extraction.warnings.filter((w) => w !== LOW_CONFIDENCE_MESSAGE);

  return (
    <section aria-label="How this document was read" className="rounded-2xl border border-border bg-white p-4 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <ScanText className="h-4 w-4 text-accent" aria-hidden="true" />
        <p className="font-medium">{extractionSummary(extraction)}</p>
        {usedOcr && <Badge tone="info">OCR applied</Badge>}
        {extraction.pageCount > 0 && <Badge>{extraction.pageCount} {extraction.pageCount === 1 ? "page" : "pages"}</Badge>}
      </div>
      {extraction.method === "Mixed" && ocrPages.length > 0 && (
        <p className="mt-1 text-xs text-muted">OCR used on {ocrPages.length === 1 ? "page" : "pages"} {ocrPages.join(", ")}.</p>
      )}
      {lowPages.length > 0 && (
        <p role="note" className="mt-3 flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {LOW_CONFIDENCE_MESSAGE} <span className="text-xs">(Affected {lowPages.length === 1 ? "page" : "pages"}: {lowPages.join(", ")}.)</span>
          </span>
        </p>
      )}
      {warnings.length > 0 && (
        <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-muted">
          {warnings.map((w, i) => <li key={i}>{w}</li>)}
        </ul>
      )}
    </section>
  );
}
