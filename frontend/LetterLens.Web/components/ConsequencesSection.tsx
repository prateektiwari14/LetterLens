import { PageBadge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import type { Consequence } from "@/types/analysis";
import { Scale } from "lucide-react";

export function ConsequencesSection({ consequences }: { consequences: Consequence[] }) {
  const stated = consequences.filter((c) => c.kind === "Stated");
  const unclear = consequences.filter((c) => c.kind !== "Stated");

  return (
    <Card aria-labelledby="cons-h">
      <CardHeader
        id="cons-h"
        icon={<Scale className="h-4 w-4" />}
        title="Potential consequences"
        description="What happens if you do not act, only where the document supports it"
      />
      {consequences.length === 0 && (
        <p className="rounded-xl border border-dashed border-border bg-slate-50 p-4 text-sm text-muted">
          No consequences were identified in this document. That does not mean there are none, so check the original if you are unsure.
        </p>
      )}
      {stated.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold">Stated in the document</h3>
          <ul className="space-y-3">
            {stated.map((c, i) => (
              <li key={i} className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p>{c.description}</p>
                  <PageBadge page={c.pageNumber} />
                </div>
                {c.evidence && <blockquote className="mt-2 border-l-2 border-amber-300 pl-3 italic text-muted">&ldquo;{c.evidence}&rdquo;</blockquote>}
              </li>
            ))}
          </ul>
        </div>
      )}
      {unclear.length > 0 && (
        <div className={stated.length ? "mt-5" : ""}>
          <h3 className="mb-1 text-sm font-semibold">Possible implications (not stated, please verify)</h3>
          <p className="mb-2 text-xs text-muted">The document does not say this directly. Treat these as interpretations and check the original or ask the sender.</p>
          <ul className="space-y-2">
            {unclear.map((c, i) => (
              <li key={i} className="rounded-xl border border-border bg-slate-50 p-4 text-sm">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p>{c.description}</p>
                  <PageBadge page={c.pageNumber} />
                </div>
                {c.evidence && <blockquote className="mt-2 border-l-2 border-slate-300 pl-3 italic text-muted">&ldquo;{c.evidence}&rdquo;</blockquote>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
