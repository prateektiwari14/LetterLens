"use client";

import { AnalyzeButton } from "@/components/AnalyzeButton";
import { ConfirmationDialog } from "@/components/ConfirmationDialog";
import { DocumentTextInput } from "@/components/DocumentTextInput";
import { DocumentUpload } from "@/components/DocumentUpload";
import { LanguageSelector } from "@/components/LanguageSelector";
import { PrivacyNotice } from "@/components/PrivacyNotice";
import { Card } from "@/components/ui/Card";
import { useAnalysis } from "@/hooks/useAnalysis";
import { cn } from "@/lib/utils";
import { validateInput } from "@/lib/validation";
import type { InputMode } from "@/types/analysis";
import { ClipboardList, FileUp } from "lucide-react";
import { useState } from "react";

const TABS: { mode: InputMode; label: string; icon: typeof FileUp }[] = [
  { mode: "file", label: "Upload document", icon: FileUp },
  { mode: "text", label: "Paste document text", icon: ClipboardList },
];

export function DocumentWorkspace() {
  const { mode, file, text, language, inputError, hasInput, setMode, setFile, setText, setLanguage, analyze } = useAnalysis();
  const [pendingMode, setPendingMode] = useState<InputMode | null>(null);

  const requestMode = (next: InputMode) => {
    if (next === mode) return;
    if (hasInput) setPendingMode(next);
    else setMode(next);
  };

  const confirmSwitch = () => {
    if (!pendingMode) return;
    if (mode === "file") setFile(null);
    else setText("");
    setMode(pendingMode);
    setPendingMode(null);
  };

  const valid = validateInput({ mode, file, text, language }) === null;

  return (
    <Card className="ll-fade-in">
      <div role="tablist" aria-label="Document input method" className="mb-5 inline-flex rounded-xl bg-slate-100 p-1">
        {TABS.map(({ mode: m, label, icon: Icon }) => (
          <button
            key={m}
            role="tab"
            type="button"
            id={`tab-${m}`}
            aria-selected={mode === m}
            aria-controls={`panel-${m}`}
            onClick={() => requestMode(m)}
            className={cn(
              "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors sm:px-4",
              mode === m ? "bg-white text-primary shadow-sm" : "text-muted hover:text-foreground",
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${mode}`} aria-labelledby={`tab-${mode}`}>
        {mode === "file" ? (
          <DocumentUpload file={file} onChange={setFile} externalError={inputError} />
        ) : (
          <DocumentTextInput value={text} onChange={setText} error={inputError} />
        )}
      </div>

      <div className="mt-6 flex flex-col gap-4 border-t border-border pt-5 sm:flex-row sm:items-end sm:justify-between">
        <LanguageSelector value={language} onChange={setLanguage} />
        <AnalyzeButton disabled={!valid} onClick={() => analyze()} />
      </div>

      <div className="mt-5"><PrivacyNotice /></div>

      <ConfirmationDialog
        open={pendingMode !== null}
        title="Switch input method?"
        confirmLabel="Discard and switch"
        onConfirm={confirmSwitch}
        onCancel={() => setPendingMode(null)}
      >
        {mode === "file" ? "The selected PDF" : "The pasted text"} will be removed if you switch. Do you want to continue?
      </ConfirmationDialog>
    </Card>
  );
}
