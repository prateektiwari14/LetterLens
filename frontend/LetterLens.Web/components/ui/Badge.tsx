import { cn } from "@/lib/utils";
import type { Level } from "@/types/analysis";
import { AlertTriangle, CheckCircle2, Info } from "lucide-react";
import type { ReactNode } from "react";

type Tone = "neutral" | "info" | "success" | "warning" | "danger";

const tones: Record<Tone, string> = {
  neutral: "bg-slate-100 text-slate-700 border-slate-200",
  info: "bg-sky-50 text-sky-800 border-sky-200",
  success: "bg-green-50 text-green-800 border-green-200",
  warning: "bg-amber-50 text-amber-900 border-amber-200",
  danger: "bg-red-50 text-red-800 border-red-200",
};

export function Badge({ tone = "neutral", children, className }: { tone?: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium", tones[tone], className)}>
      {children}
    </span>
  );
}

/** Priority is conveyed by text and icon, never colour alone. */
export function PriorityBadge({ level }: { level: Level }) {
  if (level === "high") return <Badge tone="danger"><AlertTriangle className="h-3 w-3" aria-hidden="true" />High priority</Badge>;
  if (level === "medium") return <Badge tone="warning"><Info className="h-3 w-3" aria-hidden="true" />Medium priority</Badge>;
  return <Badge tone="neutral"><CheckCircle2 className="h-3 w-3" aria-hidden="true" />Low priority</Badge>;
}

export function ConfidenceBadge({ level }: { level: Level }) {
  const label = `${level.charAt(0).toUpperCase()}${level.slice(1)} confidence`;
  return <Badge tone={level === "low" ? "warning" : level === "high" ? "success" : "info"}>{label}</Badge>;
}

export function PageBadge({ page }: { page: number | null }) {
  return page ? <Badge>Page {page}</Badge> : null;
}
