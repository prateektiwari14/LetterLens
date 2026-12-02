import { formatIsoDate, parseIsoDate } from "@/lib/validation";
import type { ActionItem, AnalysisResult, ImportantDate } from "@/types/analysis";

export type AttentionLabel = "Action required" | "Important deadline" | "Deadline needs verification" | "Review recommended" | "No action identified";

export interface Urgency {
  /** Display text for the deadline. */
  text: string;
  /** True only when the backend supplied a valid ISO date. */
  verified: boolean;
  possiblyPassed: boolean;
  time: number | null;
  source: string;
}

const DEADLINE_TYPE = /deadline|due|respon|pay|appointment|hearing/i;

function startOfTodayUtc(): number {
  const n = new Date();
  return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate());
}

function fromAction(a: ActionItem): Urgency | null {
  const d = parseIsoDate(a.dueDate);
  if (d) return { text: formatIsoDate(d), verified: true, possiblyPassed: d.getTime() < startOfTodayUtc(), time: d.getTime(), source: a.description };
  if (a.deadline) return { text: a.deadline, verified: false, possiblyPassed: false, time: null, source: a.description };
  return null;
}

function fromDate(d: ImportantDate): Urgency | null {
  const parsed = parseIsoDate(d.date);
  if (parsed && !d.needsVerification) {
    return { text: formatIsoDate(parsed), verified: true, possiblyPassed: parsed.getTime() < startOfTodayUtc(), time: parsed.getTime(), source: d.description };
  }
  const text = d.originalDateText ?? (parsed ? formatIsoDate(parsed) : null);
  return text ? { text, verified: false, possiblyPassed: false, time: null, source: d.description } : null;
}

/** Earliest verified deadline from explicit requirements; otherwise any deadline wording that needs checking. */
export function mostUrgentDeadline(result: AnalysisResult, completed: ReadonlySet<number> = new Set()): Urgency | null {
  const open = result.actionItems
    .map((a, i) => ({ a, i }))
    .filter(({ i }) => !completed.has(i))
    .map(({ a }) => a);
  const candidates: Urgency[] = [
    ...open.filter((a) => a.actionType === "ExplicitRequirement").flatMap((a) => fromAction(a) ?? []),
    ...result.importantDates.filter((d) => d.dateType && DEADLINE_TYPE.test(d.dateType)).flatMap((d) => fromDate(d) ?? []),
  ];
  const verified = candidates.filter((c) => c.verified);
  if (verified.length > 0) {
    const upcoming = verified.filter((c) => !c.possiblyPassed);
    const pool = upcoming.length > 0 ? upcoming : verified;
    return pool.reduce((best, c) => (compare(c, best) < 0 ? c : best));
  }
  return candidates[0] ?? null;
}

function compare(a: Urgency, b: Urgency): number {
  return (a.time ?? 0) - (b.time ?? 0);
}

export function attentionLabel(result: AnalysisResult, urgency: Urgency | null): AttentionLabel {
  if (result.requiresAction) {
    if (urgency?.verified) return "Important deadline";
    if (urgency) return "Deadline needs verification";
    return "Action required";
  }
  if (result.attentionLevel === "high" || result.attentionLevel === "medium" || result.actionItems.length > 0) return "Review recommended";
  return "No action identified";
}
