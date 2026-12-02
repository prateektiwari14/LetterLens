"use client";

import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { PageBadge } from "@/components/ui/Badge";
import type { AnalysisResult } from "@/types/analysis";
import { Download, ExternalLink, Quote } from "lucide-react";

// Object URLs point at the in-memory file only; nothing is uploaded or stored.
function withObjectUrl(file: File, callback: (url: string) => void) {
  const url = URL.createObjectURL(file);
  callback(url);
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

interface Evidence { source: string; quote: string; page: number | null }

function collect(r: AnalysisResult): Evidence[] {
  const items: Evidence[] = [
    ...r.actionItems.flatMap((a) => (a.evidence ? [{ source: `Supports action: ${a.description}`, quote: a.evidence, page: a.pageNumber }] : [])),
    ...r.importantDates.flatMap((d) => (d.evidence ? [{ source: `Supports date: ${d.description}`, quote: d.evidence, page: d.pageNumber }] : [])),
    ...r.consequences.flatMap((c) => (c.evidence ? [{ source: `Supports consequence: ${c.description}`, quote: c.evidence, page: c.pageNumber }] : [])),
  ];
  const seen = new Set(items.map((e) => e.quote.trim()));
  for (const ref of r.evidenceReferences) {
    if (!seen.has(ref.excerpt.trim())) {
      seen.add(ref.excerpt.trim());
      items.push({ source: "Referenced passage", quote: ref.excerpt, page: ref.pageNumber });
    }
  }
  return items;
}

export function EvidenceSection({ result, file }: { result: AnalysisResult; file: File | null }) {
  const items = collect(result);

  return (
    <Card aria-labelledby="evidence-h">
      <CardHeader
        id="evidence-h"
        icon={<Quote className="h-4 w-4" />}
        title="Evidence and source references"
        description="Excerpts the AI quoted from your document, with page numbers where known. LetterLens has not independently verified them."
        action={
          file ? (
            <div className="flex gap-2 print:hidden">
              <Button size="sm" variant="secondary" onClick={() => withObjectUrl(file, (u) => window.open(u, "_blank", "noopener"))}>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />Open original
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  withObjectUrl(file, (u) => {
                    const a = document.createElement("a");
                    a.href = u;
                    a.download = file.name;
                    a.click();
                  })
                }
              >
                <Download className="h-4 w-4" aria-hidden="true" />Download
              </Button>
            </div>
          ) : undefined
        }
      />
      {items.length === 0 ? (
        <p className="text-sm text-muted">No evidence excerpts were returned for this analysis.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((e, i) => (
            <li key={i} className="rounded-xl border border-border bg-slate-50/60 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-medium text-muted">{e.source}</p>
                <PageBadge page={e.page} />
              </div>
              <p className="mt-1.5 text-sm italic text-slate-800">“{e.quote}”</p>
            </li>
          ))}
        </ul>
      )}
      {!file && <p className="mt-3 text-xs text-muted">You pasted text, so there is no original file to open. Compare against your own copy.</p>}
    </Card>
  );
}
