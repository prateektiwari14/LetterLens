"use client";

import { ActionChecklist } from "@/components/ActionChecklist";
import { AnalysisHeader } from "@/components/AnalysisHeader";
import { ConfirmationDialog } from "@/components/ConfirmationDialog";
import { ConsequencesSection } from "@/components/ConsequencesSection";
import { ConditionsSection, DocumentOverview, ExplanationSection, KeyInformationSection, SummarySection } from "@/components/DocumentOverview";
import { ErrorMessage } from "@/components/ErrorMessage";
import { EvidenceSection } from "@/components/EvidenceSection";
import { ExtractionNotice } from "@/components/ExtractionNotice";
import { ImportantDates } from "@/components/ImportantDates";
import { SuggestedNextStep } from "@/components/SuggestedNextStep";
import { SuggestedResponse } from "@/components/SuggestedResponse";
import { UncertaintiesSection } from "@/components/UncertaintiesSection";
import { useAnalysis } from "@/hooks/useAnalysis";
import { useChat } from "@/hooks/useChat";
import type { AnalysisResult } from "@/types/analysis";
import { MessageSquare } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export function UnderstandResults() {
  const { result, resultLanguage, file, mode, analyze, reset, error, dismissError } = useAnalysis();
  const { clear: clearChat } = useChat();
  const [draft, setDraft] = useState<{ source: string; value: string } | null>(null);
  const [doneState, setDoneState] = useState<{ source: AnalysisResult; items: Set<number> } | null>(null);
  const [confirmNew, setConfirmNew] = useState(false);
  const [rerunning, setRerunning] = useState(false);

  if (!result || !resultLanguage) return null;

  const original = result.suggestedResponse ?? "";
  // The draft belongs to a specific AI suggestion; a new analysis starts from its own suggestion.
  const response = draft && draft.source === original ? draft.value : original;

  // Completion marks belong to one analysis result and live in memory only.
  const done: ReadonlySet<number> = doneState && doneState.source === result ? doneState.items : new Set<number>();
  const toggleDone = (index: number) => {
    const next = new Set(done);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    setDoneState({ source: result, items: next });
  };

  const rerun = async (lang: typeof resultLanguage) => {
    setRerunning(true);
    await analyze(lang);
    setRerunning(false);
  };

  const documentName = mode === "file" && file ? file.name : mode === "text" ? "Pasted text" : null;

  return (
    <div className="ll-fade-in mx-auto max-w-4xl space-y-5">
      <AnalysisHeader
        result={result}
        response={response}
        resultLanguage={resultLanguage}
        busy={rerunning}
        onRerun={rerun}
        onNew={() => setConfirmNew(true)}
      />
      {error && <ErrorMessage error={error} onDismiss={dismissError} />}
      {mode === "file" && <ExtractionNotice extraction={result.extraction} />}

      {result.documentText && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-white p-4 text-sm print:hidden">
          <p className="text-muted">Have a question about this document? Ask it in plain language.</p>
          <Link href="/ask" className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3 text-sm font-medium text-white hover:bg-primary-hover">
            <MessageSquare className="h-4 w-4" aria-hidden="true" />
            Ask your document
          </Link>
        </div>
      )}

      <DocumentOverview result={result} documentName={documentName} />
      <SummarySection summary={result.summary} />
      <ExplanationSection explanation={result.explanation} />
      <KeyInformationSection items={result.keyInformation} />
      <ImportantDates dates={result.importantDates} />
      <ConditionsSection result={result} />
      <ConsequencesSection consequences={result.consequences} />
      <SuggestedNextStep step={result.suggestedNextStep} />
      {result.suggestedResponse && (
        <SuggestedResponse original={original} value={response} onChange={(v) => setDraft({ source: original, value: v })} />
      )}
      <UncertaintiesSection uncertainties={result.uncertainties} disclaimer={result.disclaimer} />
      <EvidenceSection result={result} file={mode === "file" ? file : null} />

      {result.actionItems.length > 0 && (
        <details className="print:hidden">
          <summary className="cursor-pointer rounded-xl border border-border bg-white px-4 py-3 text-sm font-medium text-slate-700">
            Optional action checklist ({result.actionItems.length})
          </summary>
          <div className="mt-3">
            <ActionChecklist result={result} done={done} onToggle={toggleDone} />
          </div>
        </details>
      )}

      <ConfirmationDialog
        open={confirmNew}
        title="Analyze another document?"
        confirmLabel="Discard and start new"
        onConfirm={() => { setConfirmNew(false); reset(); clearChat(); }}
        onCancel={() => setConfirmNew(false)}
      >
        This analysis, your edits to the draft response, your ticked actions and your conversation exist only in this browser tab. They will be discarded and cannot be recovered.
      </ConfirmationDialog>
    </div>
  );
}
