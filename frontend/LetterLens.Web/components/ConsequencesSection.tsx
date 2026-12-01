import { Card, CardHeader } from "@/components/ui/Card";
import type { Consequence } from "@/types/analysis";
import { Scale } from "lucide-react";

export function ConsequencesSection({ consequences }: { consequences: Consequence[] }) {
  if (consequences.length === 0) return null;
  const stated = consequences.filter((c) => c.evidence);
  const unclear = consequences.filter((c) => !c.evidence);

  return (
    <Card aria-labelledby="cons-h" className="border-amber-200">
      <CardHeader
        id="cons-h"
        icon={<Scale className="h-4 w-4" />}
        title="Possible consequences"
        description="What the document says may happen"
      />
      {stated.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold">Stated in the document</h3>
          <ul className="space-y-3">
            {stated.map((c, i) => (
              <li key={i} className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 text-sm">
                <p>{c.description}</p>
                <blockquote className="mt-2 border-l-2 border-amber-300 pl-3 italic text-muted">“{c.evidence}”</blockquote>
              </li>
            ))}
          </ul>
        </div>
      )}
      {unclear.length > 0 && (
        <div className={stated.length ? "mt-5" : ""}>
          <h3 className="mb-1 text-sm font-semibold">Less certain</h3>
          <p className="mb-2 text-xs text-muted">No supporting quote was provided for these, so treat them as interpretations and check the original document.</p>
          <ul className="space-y-2">
            {unclear.map((c, i) => (
              <li key={i} className="rounded-xl border border-border bg-slate-50 p-4 text-sm">{c.description}</li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
