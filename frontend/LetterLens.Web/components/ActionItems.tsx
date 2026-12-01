"use client";

import { CopyButton } from "@/components/CopyButton";
import { Badge, PageBadge, PriorityBadge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { actionsText } from "@/lib/report";
import { cn } from "@/lib/utils";
import type { AnalysisResult } from "@/types/analysis";
import { CalendarClock, ListChecks } from "lucide-react";
import { useState } from "react";

export function ActionItems({ result }: { result: AnalysisResult }) {
  const items = result.actionItems;
  const [done, setDone] = useState<Set<number>>(new Set());

  const toggle = (i: number) =>
    setDone((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    <Card aria-labelledby="actions-h">
      <CardHeader
        id="actions-h"
        icon={<ListChecks className="h-4 w-4" />}
        title="What you may need to do"
        description={items.length ? `${done.size} of ${items.length} ticked off in this session` : undefined}
        action={items.length > 0 ? <CopyButton id="actions" text={actionsText(result)} label="Copy actions" /> : undefined}
      />
      {items.length === 0 ? (
        <p className="text-sm text-muted">No required actions were found in this document.</p>
      ) : (
        <>
          <ul className="space-y-3">
            {items.map((a, i) => {
              const checked = done.has(i);
              const boxId = `action-${i}`;
              return (
                <li
                  key={i}
                  className={cn(
                    "rounded-xl border p-4 transition-colors",
                    a.priority === "high" ? "border-red-200" : "border-border",
                    checked && "bg-slate-50",
                  )}
                >
                  <div className="flex gap-3">
                    <input
                      id={boxId}
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(i)}
                      className="mt-1 h-5 w-5 shrink-0 accent-[#1e2a78]"
                    />
                    <div className="min-w-0 flex-1">
                      <label htmlFor={boxId} className={cn("cursor-pointer font-medium", checked && "text-muted line-through")}>
                        {a.description}
                      </label>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <PriorityBadge level={a.priority} />
                        {a.deadline && (
                          <Badge tone={a.priority === "high" ? "danger" : "info"}>
                            <CalendarClock className="h-3 w-3" aria-hidden="true" />
                            Deadline: {a.deadline}
                          </Badge>
                        )}
                        <PageBadge page={a.pageNumber} />
                      </div>
                      {a.evidence && (
                        <blockquote className="mt-3 border-l-2 border-slate-300 pl-3 text-sm italic text-muted">“{a.evidence}”</blockquote>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-xs text-muted print:hidden">
            Ticks are only for your own reference in this browser tab. They are not saved and nothing is sent to the sender.
          </p>
        </>
      )}
    </Card>
  );
}
