"use client";

import { CollapsibleCard } from "@/components/CollapsibleCard";
import { Badge, PageBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useCompare } from "@/hooks/useCompare";
import type { ComparisonResult, DifferenceCategory, DocumentDifference, DocumentExcerpt } from "@/types/interaction";
import { AlertTriangle, ArrowLeft, CalendarClock, Equal, FileDiff, FilePlus2, FileText, FileX2, GitCompare, HelpCircle, Quote, Scale, Sparkles, Trash2 } from "lucide-react";
import { Fragment } from "react";

const CATEGORY_LABELS: Record<DifferenceCategory, string> = {
  AddedInformation: "Added information",
  MissingInformation: "Missing from a document",
  ChangedDate: "Changed date",
  ChangedAmount: "Changed amount",
  ChangedName: "Changed name",
  ChangedTerms: "Changed terms",
  Other: "Other difference",
};

/** Resolves a backend document reference (1-based index or file name) to a 0-based index, or -1. */
export function resolveDocument(ref: string, names: string[]): number {
  const value = ref.trim().toLowerCase();
  const byName = names.findIndex((n) => n.trim().toLowerCase() === value);
  if (byName >= 0) return byName;
  const m = /^\D*(\d+)\D*$/.exec(value);
  if (m) {
    const n = Number(m[1]);
    if (n >= 1 && n <= names.length) return n - 1;
  }
  return -1;
}

function docLabel(ref: string, names: string[]): string {
  const i = resolveDocument(ref, names);
  return i >= 0 ? names[i] : ref;
}

function involvedIndexes(d: DocumentDifference, names: string[]): number[] {
  const set = new Set<number>();
  [...d.documentsInvolved, ...d.excerpts.map((e) => e.document)].forEach((r) => {
    const i = resolveDocument(r, names);
    if (i >= 0) set.add(i);
  });
  return [...set].sort((a, b) => a - b);
}

function pagesFor(d: DocumentDifference, index: number, names: string[]): number[] {
  const pages = d.excerpts.filter((e) => resolveDocument(e.document, names) === index && e.pageNumber).map((e) => e.pageNumber!);
  return [...new Set(pages)].sort((a, b) => a - b);
}

function columnsClass(count: number): string {
  if (count >= 3) return "grid-cols-1 sm:grid-cols-2 xl:grid-cols-3";
  if (count === 2) return "grid-cols-1 md:grid-cols-2";
  return "grid-cols-1";
}

function DocBadges({ refs, names }: { refs: string[]; names: string[] }) {
  if (refs.length === 0) return <span className="text-muted">&mdash;</span>;
  return (
    <span className="flex flex-wrap gap-1">
      {refs.map((r, i) => <Badge key={i} className="max-w-full break-all">{docLabel(r, names)}</Badge>)}
    </span>
  );
}

function ExcerptList({ excerpts }: { excerpts: DocumentExcerpt[] }) {
  return (
    <ul className="space-y-2">
      {excerpts.map((e, i) => (
        <li key={i} className="rounded-lg bg-white p-3 text-sm">
          <PageBadge page={e.pageNumber} />
          <p className={e.pageNumber ? "mt-1 italic text-slate-700" : "italic text-slate-700"}>&ldquo;{e.excerpt}&rdquo;</p>
        </li>
      ))}
    </ul>
  );
}

function DifferenceCard({ d, names }: { d: DocumentDifference; names: string[] }) {
  const indexes = involvedIndexes(d, names);
  const unmatched = d.excerpts.filter((e) => resolveDocument(e.document, names) < 0);
  const unresolvedPages = indexes.length === 0 ? d.pageNumbers : [];
  return (
    <li className="rounded-xl border border-border bg-white p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="info">{CATEGORY_LABELS[d.category]}</Badge>
        {d.potentiallySignificant && (
          <Badge tone="warning"><AlertTriangle className="h-3 w-3" aria-hidden="true" />Potentially significant</Badge>
        )}
        {d.basis && <Badge>{d.basis === "Explicit" ? "Stated in the texts" : d.basis === "Interpretative" ? "Interpretation" : d.basis}</Badge>}
      </div>
      <p className="mt-2 text-[15px] leading-7 text-foreground">{d.description}</p>

      {indexes.length > 0 && (
        <div className={`mt-3 grid gap-3 ${columnsClass(indexes.length)}`}>
          {indexes.map((i) => {
            const own = d.excerpts.filter((e) => resolveDocument(e.document, names) === i);
            const pages = pagesFor(d, i, names);
            return (
              <div key={i} className="min-w-0 rounded-lg border border-border bg-slate-50 p-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{i + 1}. {names[i]}</span>
                </p>
                {pages.length > 0 && <p className="mt-1 text-xs text-muted">{pages.length === 1 ? "Page" : "Pages"} {pages.join(", ")}</p>}
                <div className="mt-2">
                  {own.length > 0 ? <ExcerptList excerpts={own} /> : <p className="text-xs text-muted">No excerpt provided for this document.</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {unmatched.length > 0 && (
        <div className="mt-3 rounded-lg border border-border bg-slate-50 p-3">
          <p className="mb-2 text-xs font-semibold text-muted">Other excerpts</p>
          <ExcerptList excerpts={unmatched} />
        </div>
      )}
      {unresolvedPages.length > 0 && <p className="mt-2 text-xs text-muted">Pages referenced: {unresolvedPages.join(", ")}</p>}
      {d.significance && (
        <p className="mt-3 border-l-2 border-accent pl-3 text-sm text-slate-800">
          <span className="font-semibold">Why it may matter: </span>
          {d.significance}
        </p>
      )}
    </li>
  );
}

function DifferenceSection({
  id,
  title,
  description,
  icon,
  items,
  names,
  empty,
}: {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  items: DocumentDifference[];
  names: string[];
  empty: string;
}) {
  return (
    <CollapsibleCard
      id={id}
      title={title}
      description={description}
      icon={icon}
      copyText={items.map((d) => `- ${d.description}${d.significance ? ` (Why it may matter: ${d.significance})` : ""}`).join("\n")}
    >
      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-slate-50 p-4 text-sm text-muted">{empty}</p>
      ) : (
        <ul className="space-y-3">{items.map((d, i) => <DifferenceCard key={i} d={d} names={names} />)}</ul>
      )}
    </CollapsibleCard>
  );
}

function OverviewTable({ result, names }: { result: ComparisonResult; names: string[] }) {
  const rows = result.differences;
  return (
    <CollapsibleCard
      id="key-differences"
      title="Key differences"
      description="All observed differences at a glance. Details follow below."
      icon={<FileDiff className="h-4 w-4" />}
      copyText={rows.map((d) => `- [${CATEGORY_LABELS[d.category]}] ${d.description}`).join("\n")}
    >
      {rows.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border bg-slate-50 p-4 text-sm text-muted">No differences were identified between these documents.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
            <caption className="sr-only">Differences between the compared documents</caption>
            <thead className="bg-slate-50 text-xs uppercase tracking-wide text-muted">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">Type</th>
                <th scope="col" className="px-3 py-2 font-medium">Difference</th>
                <th scope="col" className="px-3 py-2 font-medium">Documents</th>
                <th scope="col" className="px-3 py-2 font-medium">Pages</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((d, i) => {
                const idx = involvedIndexes(d, names);
                return (
                  <tr key={i} className="border-t border-border align-top">
                    <td className="px-3 py-2.5">
                      <Badge tone="info">{CATEGORY_LABELS[d.category]}</Badge>
                      {d.potentiallySignificant && <Badge tone="warning" className="mt-1">Potentially significant</Badge>}
                    </td>
                    <td className="px-3 py-2.5 text-slate-800">{d.description}</td>
                    <td className="px-3 py-2.5"><DocBadges refs={d.documentsInvolved} names={names} /></td>
                    <td className="px-3 py-2.5 text-xs text-muted">
                      {idx.length > 0
                        ? idx.map((i2) => {
                            const p = pagesFor(d, i2, names);
                            return p.length ? <div key={i2}>Doc {i2 + 1}: {p.join(", ")}</div> : null;
                          })
                        : null}
                      {idx.every((i2) => pagesFor(d, i2, names).length === 0) && (d.pageNumbers.length > 0 ? d.pageNumbers.join(", ") : "\u2014")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </CollapsibleCard>
  );
}

function EvidenceByDocument({ result, names }: { result: ComparisonResult; names: string[] }) {
  const all: DocumentExcerpt[] = [...result.differences.flatMap((d) => d.excerpts), ...result.similarities.flatMap((s) => s.evidence)];
  const seen = new Set<string>();
  const unique = all.filter((e) => {
    const key = `${e.document}|${e.pageNumber}|${e.excerpt.trim()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const unmatched = unique.filter((e) => resolveDocument(e.document, names) < 0);
  return (
    <CollapsibleCard
      id="evidence"
      title="Supporting evidence"
      description="Excerpts the AI quoted from each document. LetterLens has not independently verified them."
      icon={<Quote className="h-4 w-4" />}
      defaultOpen={false}
    >
      {unique.length === 0 ? (
        <p className="text-sm text-muted">No supporting excerpts were returned for this comparison.</p>
      ) : (
        <div className={`grid gap-3 ${columnsClass(names.length)}`}>
          {names.map((n, i) => {
            const own = unique.filter((e) => resolveDocument(e.document, names) === i);
            return (
              <div key={i} className="min-w-0 rounded-lg border border-border bg-slate-50 p-3">
                <p className="truncate text-xs font-semibold text-primary">{i + 1}. {n}</p>
                <div className="mt-2">{own.length ? <ExcerptList excerpts={own} /> : <p className="text-xs text-muted">No excerpts.</p>}</div>
              </div>
            );
          })}
        </div>
      )}
      {unmatched.length > 0 && (
        <div className="mt-3 rounded-lg border border-border bg-slate-50 p-3">
          <p className="mb-2 text-xs font-semibold text-muted">Excerpts not matched to a document</p>
          <ExcerptList excerpts={unmatched} />
        </div>
      )}
    </CollapsibleCard>
  );
}

export function CompareResults() {
  const { result, docs, backToDocuments, clear } = useCompare();
  if (!result) return null;

  const names = result.documentNames.length > 0 ? result.documentNames : docs.filter((d) => d.status === "ready").map((d) => d.file.name);
  const by = (cats: DifferenceCategory[]) => result.differences.filter((d) => cats.includes(d.category));
  const significant = result.differences.filter((d) => d.potentiallySignificant);

  return (
    <div className="ll-fade-in mx-auto max-w-5xl space-y-5">
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight text-primary sm:text-3xl">
              <GitCompare className="h-6 w-6 shrink-0" aria-hidden="true" />
              Document comparison
            </h1>
            <ol className="mt-3 space-y-1 text-sm">
              {names.map((n, i) => (
                <li key={i} className="flex min-w-0 items-center gap-2">
                  <Badge>Document {i + 1}</Badge>
                  <span className="truncate font-medium">{n}</span>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-xs text-muted">Documents are listed in the order you uploaded them. LetterLens does not assume any document is newer.</p>
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            <Button variant="secondary" onClick={backToDocuments}>
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to documents
            </Button>
            <Button variant="secondary" onClick={clear}>
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Start new comparison
            </Button>
          </div>
        </div>
      </Card>

      {!result.comparedReliably && (
        <p role="alert" className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            <strong className="font-semibold">This comparison may not be fully reliable.</strong>{" "}
            {result.reliabilityNote ?? "Some content could not be compared with confidence. Please verify against the originals."}
          </span>
        </p>
      )}
      {result.comparedReliably && result.reliabilityNote && (
        <p className="rounded-xl border border-border bg-white p-4 text-sm text-muted">{result.reliabilityNote}</p>
      )}

      <CollapsibleCard id="overall" title="Overall comparison summary" icon={<Sparkles className="h-4 w-4" />} copyText={result.overallSummary}>
        <p className="text-lg leading-8 text-foreground">{result.overallSummary}</p>
      </CollapsibleCard>

      <CollapsibleCard
        id="common"
        title="Common information"
        description="What the documents agree on"
        icon={<Equal className="h-4 w-4" />}
        copyText={result.similarities.map((s) => `- ${s.description}`).join("\n")}
      >
        {result.similarities.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-slate-50 p-4 text-sm text-muted">No common information was identified.</p>
        ) : (
          <ul className="space-y-3">
            {result.similarities.map((s, i) => (
              <li key={i} className="rounded-xl border border-border bg-white p-4">
                <p className="text-[15px] leading-7">{s.description}</p>
                {s.documents.length > 0 && <div className="mt-2"><DocBadges refs={s.documents} names={names} /></div>}
                {s.evidence.length > 0 && (
                  <div className={`mt-3 grid gap-3 ${columnsClass(Math.min(names.length, 3))}`}>
                    {s.evidence.map((e, j) => (
                      <div key={j} className="min-w-0 rounded-lg border border-border bg-slate-50 p-3 text-sm">
                        <p className="text-xs font-semibold text-primary">{docLabel(e.document, names)}</p>
                        <PageBadge page={e.pageNumber} />
                        <p className="mt-1 italic text-slate-700">&ldquo;{e.excerpt}&rdquo;</p>
                      </div>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </CollapsibleCard>

      <OverviewTable result={result} names={names} />

      <DifferenceSection
        id="added"
        title="Added information"
        description="Content that appears in one document but not in the others"
        icon={<FilePlus2 className="h-4 w-4" />}
        items={by(["AddedInformation"])}
        names={names}
        empty="No added information was identified."
      />
      <DifferenceSection
        id="missing"
        title="Information absent from another document"
        description="Content present in one document and missing from another"
        icon={<FileX2 className="h-4 w-4" />}
        items={by(["MissingInformation"])}
        names={names}
        empty="No missing information was identified."
      />
      <DifferenceSection
        id="amounts-dates"
        title="Changed amounts and dates"
        description="Figures and dates that differ between documents"
        icon={<CalendarClock className="h-4 w-4" />}
        items={by(["ChangedAmount", "ChangedDate"])}
        names={names}
        empty="No changed amounts or dates were identified."
      />
      <DifferenceSection
        id="terms"
        title="Changed conditions and terms"
        description="Conditions, obligations or wording that differ"
        icon={<Scale className="h-4 w-4" />}
        items={by(["ChangedTerms"])}
        names={names}
        empty="No changed conditions or terms were identified."
      />
      {by(["ChangedName", "Other"]).length > 0 && (
        <DifferenceSection
          id="other"
          title="Other differences"
          description="Names and other differences"
          icon={<FileDiff className="h-4 w-4" />}
          items={by(["ChangedName", "Other"])}
          names={names}
          empty=""
        />
      )}

      <CollapsibleCard
        id="significant"
        title="Potentially significant differences"
        description="Differences that may deserve extra attention. These are observations, not confirmed legal changes."
        icon={<AlertTriangle className="h-4 w-4" />}
        copyText={[...result.potentiallySignificantChanges, ...significant.map((d) => d.description)].map((t) => `- ${t}`).join("\n")}
      >
        {result.potentiallySignificantChanges.length === 0 && significant.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-slate-50 p-4 text-sm text-muted">No potentially significant differences were flagged.</p>
        ) : (
          <Fragment>
            {result.potentiallySignificantChanges.length > 0 && (
              <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-7 text-slate-800">
                {result.potentiallySignificantChanges.map((t, i) => <li key={i}>{t}</li>)}
              </ul>
            )}
            {significant.length > 0 && (
              <ul className={`space-y-3 ${result.potentiallySignificantChanges.length > 0 ? "mt-4" : ""}`}>
                {significant.map((d, i) => <DifferenceCard key={i} d={d} names={names} />)}
              </ul>
            )}
          </Fragment>
        )}
      </CollapsibleCard>

      <CollapsibleCard
        id="uncertainties"
        title="Uncertainties"
        description="Things the AI could not determine with confidence"
        icon={<HelpCircle className="h-4 w-4" />}
        copyText={result.uncertainties.map((u) => `- ${u}`).join("\n")}
      >
        {result.uncertainties.length === 0 ? (
          <p className="text-sm text-muted">No uncertainties were reported.</p>
        ) : (
          <ul className="list-disc space-y-1.5 pl-5 text-[15px] leading-7 text-slate-800">
            {result.uncertainties.map((u, i) => <li key={i}>{u}</li>)}
          </ul>
        )}
      </CollapsibleCard>

      <EvidenceByDocument result={result} names={names} />

      <p className="px-1 text-xs text-muted">{result.disclaimer}</p>
    </div>
  );
}
