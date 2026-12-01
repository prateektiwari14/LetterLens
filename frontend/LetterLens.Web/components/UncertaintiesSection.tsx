import { Card, CardHeader } from "@/components/ui/Card";
import { AlertTriangle, Info } from "lucide-react";

export function UncertaintiesSection({ uncertainties, disclaimer }: { uncertainties: string[]; disclaimer: string }) {
  return (
    <div className="space-y-4">
      {uncertainties.length > 0 && (
        <Card aria-labelledby="unc-h" className="border-amber-200 bg-amber-50/40">
          <CardHeader
            id="unc-h"
            icon={<AlertTriangle className="h-4 w-4" />}
            title="Things that are unclear"
            description="Please double-check these in the original document"
          />
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-slate-800">
            {uncertainties.map((u, i) => <li key={i}>{u}</li>)}
          </ul>
        </Card>
      )}
      <p className="flex gap-2 rounded-xl border border-border bg-white px-4 py-3 text-xs leading-relaxed text-muted">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span><strong className="font-semibold">Disclaimer:</strong> {disclaimer}</span>
      </p>
    </div>
  );
}
