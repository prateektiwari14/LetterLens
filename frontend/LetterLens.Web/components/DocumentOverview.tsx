"use client";

import { CollapsibleCard } from "@/components/CollapsibleCard";
import { FormattedText } from "@/components/FormattedText";
import { Badge, PageBadge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import type { AnalysisResult } from "@/types/analysis";
import { AlertTriangle, BookOpenText, FileSearch, KeyRound, ListChecks, ScrollText } from "lucide-react";

export function DocumentOverview({ result, documentName }: { result: AnalysisResult; documentName: string | null }) {
  const rows: [string, string | null][] = [
    ["File", documentName],
    ["Document type", result.documentType],
    ["From", result.sender],
    ["Addressed to", result.recipient],
    ["Original language", result.originalLanguage],
    ["Explained in", result.outputLanguage || null],
    ["Pages", result.extraction && result.extraction.pageCount > 0 ? String(result.extraction.pageCount) : null],
  ];
  return (
    <Card aria-labelledby="overview-h">
      <CardHeader id="overview-h" icon={<FileSearch className="h-4 w-4" />} title="Document overview" description="What kind of document this is" />
      <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
        {rows.map(([label, value]) =>
          value ? (
            <div key={label}>
              <dt className="text-xs font-medium uppercase tracking-wide text-muted">{label}</dt>
              <dd className="mt-0.5 break-words font-medium text-foreground">{value}</dd>
            </div>
          ) : null,
        )}
      </dl>
    </Card>
  );
}

export function SummarySection({ summary }: { summary: string }) {
  return (
    <CollapsibleCard id="summary" title="Short summary" icon={<ScrollText className="h-4 w-4" />} copyText={summary}>
      <p className="text-lg leading-8 text-foreground">{summary}</p>
    </CollapsibleCard>
  );
}

export function ExplanationSection({ explanation }: { explanation: string }) {
  return (
    <CollapsibleCard
      id="explanation"
      title="Detailed explanation"
      description="In plain language"
      icon={<BookOpenText className="h-4 w-4" />}
      copyText={explanation}
    >
      <FormattedText text={explanation} />
    </CollapsibleCard>
  );
}

export function KeyInformationSection({ items }: { items: string[] }) {
  return (
    <CollapsibleCard
      id="key-info"
      title="Key information"
      description="The main facts stated in the document"
      icon={<KeyRound className="h-4 w-4" />}
      copyText={items.join("\n")}
    >
      {items.length === 0 ? (
        <p className="text-sm text-muted">No key information was returned for this document.</p>
      ) : (
        <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-7 text-slate-800">
          {items.map((t, i) => <li key={i}>{t}</li>)}
        </ul>
      )}
    </CollapsibleCard>
  );
}

const KIND_LABELS: Record<string, { label: string; tone: "danger" | "info" | "neutral" | "warning" }> = {
  ExplicitRequirement: { label: "Stated requirement", tone: "danger" },
  Request: { label: "Request", tone: "info" },
  Condition: { label: "Condition", tone: "warning" },
  Recommendation: { label: "Recommendation", tone: "neutral" },
};

export function ConditionsSection({ result }: { result: AnalysisResult }) {
  const items = result.conditionsAndObligations;
  const copy = items.map((c) => `- ${c.description}`).join("\n");
  return (
    <CollapsibleCard
      id="conditions"
      title="Requests, conditions and obligations"
      description="Only items labelled “Stated requirement” are obligations the document itself states"
      icon={<ListChecks className="h-4 w-4" />}
      copyText={copy}
    >
      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-slate-50 p-4 text-sm text-muted">
          No specific requests, conditions or obligations were identified in this document.
        </p>
      ) : (
        <ul className="space-y-3">
          {items.map((c, i) => {
            const kind = c.kind ? KIND_LABELS[c.kind] : undefined;
            return (
              <li key={i} className="rounded-xl border border-border bg-white p-4">
                <div className="flex flex-wrap items-center gap-2">
                  {kind && <Badge tone={kind.tone}>{kind.label}</Badge>}
                  <PageBadge page={c.pageNumber} />
                </div>
                <p className="mt-1.5 text-sm text-slate-800">{c.description}</p>
                {c.evidence && (
                  <blockquote className="mt-3 border-l-2 border-slate-300 pl-3 text-sm italic text-muted">&ldquo;{c.evidence}&rdquo;</blockquote>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {items.some((c) => c.kind === "ExplicitRequirement") && (
        <p className="mt-3 flex items-center gap-2 text-xs text-muted">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Always check the original document for exact wording.
        </p>
      )}
    </CollapsibleCard>
  );
}
