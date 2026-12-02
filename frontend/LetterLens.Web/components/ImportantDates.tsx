import { Badge, ConfidenceBadge, PageBadge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { formatIsoDate, parseIsoDate } from "@/lib/validation";
import type { ImportantDate } from "@/types/analysis";
import { CalendarClock, HelpCircle } from "lucide-react";

function DateCard({ item }: { item: ImportantDate }) {
  const parsed = parseIsoDate(item.date);
  const uncertain = !parsed || item.needsVerification || item.confidence === "low";
  const primary = parsed ? formatIsoDate(parsed) : "Needs verification";
  const showOriginal = item.originalDateText && item.originalDateText.trim() !== primary;

  return (
    <li className={`rounded-xl border p-4 ${uncertain ? "border-amber-200 bg-amber-50/40" : "border-border bg-white"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-base font-semibold">{primary}</span>
        {item.dateType && <Badge tone="info">{item.dateType}</Badge>}
        <ConfidenceBadge level={item.confidence} />
        {uncertain && (
          <Badge tone="warning"><HelpCircle className="h-3 w-3" aria-hidden="true" />Needs verification</Badge>
        )}
        <PageBadge page={item.pageNumber} />
      </div>
      <p className="mt-1.5 text-sm text-slate-800">{item.description}</p>
      {showOriginal && <p className="mt-1 text-xs text-muted">Written in the document as: &ldquo;{item.originalDateText}&rdquo;</p>}
      {item.confidenceNote && <p className="mt-1 text-xs text-warning">{item.confidenceNote}</p>}
      {item.evidence && (
        <blockquote className="mt-3 border-l-2 border-slate-300 pl-3 text-sm italic text-muted">&ldquo;{item.evidence}&rdquo;</blockquote>
      )}
    </li>
  );
}

export function ImportantDates({ dates }: { dates: ImportantDate[] }) {
  const sorted = [...dates].sort((a, b) => {
    const da = parseIsoDate(a.date)?.getTime() ?? Number.POSITIVE_INFINITY;
    const db = parseIsoDate(b.date)?.getTime() ?? Number.POSITIVE_INFINITY;
    return da - db;
  });
  return (
    <Card aria-labelledby="dates-h">
      <CardHeader
        id="dates-h"
        icon={<CalendarClock className="h-4 w-4" />}
        title="Important dates and deadlines"
        description="Dates found in the document, earliest first, with the original wording"
      />
      {sorted.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-slate-50 p-4 text-sm text-muted">No specific dates were found in this document.</p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">{sorted.map((d, i) => <DateCard key={i} item={d} />)}</ul>
      )}
    </Card>
  );
}
