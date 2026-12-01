"use client";

import { ActionItems } from "@/components/ActionItems";
import { AnalysisHeader } from "@/components/AnalysisHeader";
import { ConfirmationDialog } from "@/components/ConfirmationDialog";
import { ConsequencesSection } from "@/components/ConsequencesSection";
import { ErrorMessage } from "@/components/ErrorMessage";
import { EvidenceSection } from "@/components/EvidenceSection";
import { ImportantDates } from "@/components/ImportantDates";
import { ExplanationSection, SummaryCard } from "@/components/SummaryCard";
import { SuggestedNextStep } from "@/components/SuggestedNextStep";
import { SuggestedResponse } from "@/components/SuggestedResponse";
import { UncertaintiesSection } from "@/components/UncertaintiesSection";
import { useAnalysis } from "@/hooks/useAnalysis";
import { useState } from "react";

export function AnalysisResults() {
  const { result, resultLanguage, file, mode, analyze, reset, error, dismissError } = useAnalysis();
  const [draft, setDraft] = useState<{ source: string; value: string } | null>(null);
  const [confirmNew, setConfirmNew] = useState(false);
  const [rerunning, setRerunning] = useState(false);

  if (!result || !resultLanguage) return null;

  const original = result.suggestedResponse ?? "";
  // The draft belongs to a specific AI suggestion; a new analysis starts from its own suggestion.
  const response = draft && draft.source === original ? draft.value : original;

  const rerun = async (lang: typeof resultLanguage) => {
    setRerunning(true);
    await analyze(lang);
    setRerunning(false);
  };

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
      <SummaryCard summary={result.summary} />
      <ActionItems result={result} />
      <ImportantDates dates={result.importantDates} />
      <ExplanationSection explanation={result.explanation} />
      <ConsequencesSection consequences={result.consequences} />
      <SuggestedNextStep step={result.suggestedNextStep} />
      {result.suggestedResponse && (
        <SuggestedResponse original={original} value={response} onChange={(v) => setDraft({ source: original, value: v })} />
      )}
      <EvidenceSection result={result} file={mode === "file" ? file : null} />
      <UncertaintiesSection uncertainties={result.uncertainties} disclaimer={result.disclaimer} />

      <ConfirmationDialog
        open={confirmNew}
        title="Analyze another document?"
        confirmLabel="Discard and start new"
        onConfirm={() => { setConfirmNew(false); reset(); }}
        onCancel={() => setConfirmNew(false)}
      >
        This analysis, your edits to the draft response and your ticked actions exist only in this browser tab. They will be discarded and cannot be recovered.
      </ConfirmationDialog>
    </div>
  );
}
