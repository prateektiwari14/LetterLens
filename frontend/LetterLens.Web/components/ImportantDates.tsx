import { Badge, ConfidenceBadge, PageBadge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { formatIsoDate, parseIsoDate } from "@/lib/validation";
import type { ImportantDate } from "@/types/analysis";
import { CalendarClock, HelpCircle } from "lucide-react";

function DateCard({ item }: { item: ImportantDate }) {
  const parsed = parseIsoDate(item.date);
  const uncertain = !parsed || item.confidence === "low";
  const primary = parsed ? formatIsoDate(parsed) : (item.originalDateText ?? "Date not stated clearly");
  const showOriginal = parsed && item.originalDateText && item.originalDateText.trim() !== primary;

  return (
    <li className={`rounded-xl border p-4 ${uncertain ? "border-amber-200 bg-amber-50/40" : "border-border bg-white"}`}>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-base font-semibold">{primary}</span>
        <ConfidenceBadge level={item.confidence} />
        {uncertain && (
          <Badge tone="warning"><HelpCircle className="h-3 w-3" aria-hidden="true" />Please check this date</Badge>
        )}
        <PageBadge page={item.pageNumber} />
      </div>
      <p className="mt-1.5 text-sm text-slate-800">{item.description}</p>
      {showOriginal && <p className="mt-1 text-xs text-muted">Written in the document as: “{item.originalDateText}”</p>}
      {item.evidence && (
        <blockquote className="mt-3 border-l-2 border-slate-300 pl-3 text-sm italic text-muted">“{item.evidence}”</blockquote>
      )}
    </li>
  );
}

export function ImportantDates({ dates }: { dates: ImportantDate[] }) {
  return (
    <Card aria-labelledby="dates-h">
      <CardHeader
        id="dates-h"
        icon={<CalendarClock className="h-4 w-4" />}
        title="Important dates"
        description="Dates found in the document, shown as written"
      />
      {dates.length === 0 ? (
        <p className="text-sm text-muted">No specific dates were found in this document.</p>
      ) : (
        <ul className="space-y-3">{dates.map((d, i) => <DateCard key={i} item={d} />)}</ul>
      )}
    </Card>
  );
}
