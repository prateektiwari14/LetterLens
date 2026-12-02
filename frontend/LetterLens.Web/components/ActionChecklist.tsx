"use client";

import { CopyButton } from "@/components/CopyButton";
import { Badge, PageBadge, PriorityBadge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { formatIsoDate, parseIsoDate } from "@/lib/validation";
import { actionItemText, actionsText } from "@/lib/report";
import { cn } from "@/lib/utils";
import type { ActionItem, AnalysisResult, Level } from "@/types/analysis";
import { CalendarClock, FileCheck2, Lightbulb, ListChecks } from "lucide-react";

const RANK: Record<Level, number> = { high: 0, medium: 1, low: 2 };

function deadlineText(a: ActionItem): string | null {
  const iso = parseIsoDate(a.dueDate);
  if (iso) return formatIsoDate(iso);
  return a.deadline;
}

export function ActionChecklist({
  result,
  done,
  onToggle,
}: {
  result: AnalysisResult;
  done: ReadonlySet<number>;
  onToggle: (index: number) => void;
}) {
  const items = result.actionItems
    .map((a, i) => ({ a, i }))
    .sort((x, y) => {
      const e = Number(y.a.actionType === "ExplicitRequirement") - Number(x.a.actionType === "ExplicitRequirement");
      return e !== 0 ? e : RANK[x.a.priority] - RANK[y.a.priority];
    });

  return (
    <Card aria-labelledby="actions-h" className="border-2 border-indigo-200">
      <CardHeader
        id="actions-h"
        icon={<ListChecks className="h-4 w-4" />}
        title="Your action checklist"
        description={items.length ? `${done.size} of ${items.length} marked complete in this session` : undefined}
        action={items.length > 0 ? <CopyButton id="actions" text={actionsText(result)} label="Copy all actions" /> : undefined}
      />
      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-slate-50 p-4 text-sm text-muted">
          No actions were identified in this document. If you expected something, please check the original.
        </p>
      ) : (
        <>
          <ul className="space-y-3">
            {items.map(({ a, i }) => {
              const checked = done.has(i);
              const boxId = `action-${i}`;
              const explicit = a.actionType === "ExplicitRequirement";
              const deadline = deadlineText(a);
              return (
                <li
                  key={i}
                  className={cn(
                    "rounded-xl border border-l-4 p-4 transition-colors",
                    explicit ? "border-l-primary" : "border-l-accent border-dashed",
                    a.priority === "high" && !checked ? "border-red-200" : "border-border",
                    checked && "bg-slate-50",
                  )}
                >
                  <div className="flex gap-3">
                    <input
                      id={boxId}
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggle(i)}
                      className="mt-1 h-5 w-5 shrink-0 accent-[#1e2a78] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    />
                    <div className="min-w-0 flex-1">
                      <label htmlFor={boxId} className={cn("cursor-pointer font-medium", checked && "text-muted line-through")}>
                        {a.description}
                      </label>
                      {a.reason && (
                        <p className="mt-1 text-sm text-slate-700">
                          <span className="font-medium">Why it matters:</span> {a.reason}
                        </p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        {explicit ? (
                          <Badge tone="info"><FileCheck2 className="h-3 w-3" aria-hidden="true" />Required by the document</Badge>
                        ) : (
                          <Badge tone="neutral"><Lightbulb className="h-3 w-3" aria-hidden="true" />Suggested by LetterLens</Badge>
                        )}
                        <PriorityBadge level={a.priority} />
                        {deadline ? (
                          <Badge tone={a.priority === "high" ? "danger" : "info"}>
                            <CalendarClock className="h-3 w-3" aria-hidden="true" />
                            Deadline: {deadline}
                          </Badge>
                        ) : (
                          <Badge>No deadline stated</Badge>
                        )}
                        <PageBadge page={a.pageNumber} />
                      </div>
                      {a.evidence && (
                        <blockquote className="mt-3 border-l-2 border-slate-300 pl-3 text-sm italic text-muted">&ldquo;{a.evidence}&rdquo;</blockquote>
                      )}
                      <div className="mt-3">
                        <CopyButton id={`action-copy-${i}`} text={actionItemText(a)} label="Copy action" variant="ghost" />
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-xs text-muted print:hidden">
            Completion marks exist only in this browser tab. They are not saved and nothing is sent to the sender.
            Items marked &ldquo;Suggested by LetterLens&rdquo; are recommendations, not requirements stated in the document.
          </p>
        </>
      )}
    </Card>
  );
}
