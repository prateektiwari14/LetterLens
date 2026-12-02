import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import type { AttentionLabel, Urgency } from "@/lib/attention";
import { cn } from "@/lib/utils";
import type { AnalysisResult } from "@/types/analysis";
import { AlertTriangle, CalendarClock, CheckCircle2, ClipboardCheck, Eye, HelpCircle } from "lucide-react";

const STYLE: Record<AttentionLabel, { icon: typeof AlertTriangle; box: string; iconBox: string }> = {
  "Action required": { icon: ClipboardCheck, box: "border-indigo-200 bg-indigo-50/60", iconBox: "bg-primary text-white" },
  "Important deadline": { icon: CalendarClock, box: "border-red-200 bg-red-50/60", iconBox: "bg-danger text-white" },
  "Deadline needs verification": { icon: HelpCircle, box: "border-amber-200 bg-amber-50/60", iconBox: "bg-warning text-white" },
  "Review recommended": { icon: Eye, box: "border-sky-200 bg-sky-50/60", iconBox: "bg-accent text-white" },
  "No action identified": { icon: CheckCircle2, box: "border-green-200 bg-green-50/60", iconBox: "bg-success text-white" },
};

function explanation(result: AnalysisResult): string {
  const explicit = result.actionItems.filter((a) => a.actionType === "ExplicitRequirement").length;
  const suggested = result.actionItems.length - explicit;
  const parts: string[] = [];
  if (explicit > 0) parts.push(`The document asks for ${explicit} ${explicit === 1 ? "action" : "actions"}.`);
  if (suggested > 0) parts.push(`LetterLens also suggests ${suggested} ${suggested === 1 ? "step" : "steps"} that the document itself does not require.`);
  if (parts.length === 0) parts.push("LetterLens did not find anything the document asks you to do.");
  return parts.join(" ");
}

export function AttentionPanel({ result, label, urgency }: { result: AnalysisResult; label: AttentionLabel; urgency: Urgency | null }) {
  const { icon: Icon, box, iconBox } = STYLE[label];
  const level = result.attentionLevel;

  return (
    <Card aria-labelledby="attention-h" className={cn("border-2", box)}>
      <div className="flex gap-4">
        <span className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-xl", iconBox)} aria-hidden="true">
          <Icon className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Attention required</p>
          <h2 id="attention-h" className="mt-0.5 text-xl font-bold tracking-tight text-primary sm:text-2xl">{label}</h2>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge tone={result.requiresAction ? "danger" : "neutral"}>
              {result.requiresAction ? "Action is required" : "No required action found"}
            </Badge>
            {level && (
              <Badge tone={level === "high" ? "danger" : level === "medium" ? "warning" : "neutral"}>
                <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                {level.charAt(0).toUpperCase() + level.slice(1)} attention level
              </Badge>
            )}
          </div>
          <p className="mt-3 text-sm leading-6 text-slate-800">{explanation(result)}</p>
          {urgency && (
            <div className="mt-3 rounded-lg border border-border bg-white/80 p-3 text-sm">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <CalendarClock className="h-4 w-4 text-primary" aria-hidden="true" />
                <span className="font-semibold">{urgency.verified ? "Most urgent deadline:" : "Deadline as written (needs verification):"}</span>
                <span>{urgency.text}</span>
              </p>
              {urgency.possiblyPassed && <p className="mt-1 text-xs text-warning">This date may already have passed. Please check the original document.</p>}
              <p className="mt-1 text-xs text-muted">For: {urgency.source}</p>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}
