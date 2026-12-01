"use client";

import { CopyButton } from "@/components/CopyButton";
import { DownloadMenu } from "@/components/DownloadMenu";
import { LanguageSelector } from "@/components/LanguageSelector";
import { Logo } from "@/components/Logo";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { fullReportText } from "@/lib/report";
import type { AnalysisResult, LanguageCode } from "@/types/analysis";
import { CheckCircle2, Languages, Loader2, RefreshCw } from "lucide-react";
import { useState } from "react";

export function AnalysisHeader({
  result,
  response,
  resultLanguage,
  busy,
  onRerun,
  onNew,
}: {
  result: AnalysisResult;
  response: string;
  resultLanguage: LanguageCode;
  busy: boolean;
  onRerun: (lang: LanguageCode) => void;
  onNew: () => void;
}) {
  const [target, setTarget] = useState<LanguageCode>(resultLanguage);

  return (
    <Card>
      <div className="mb-4 hidden items-center justify-between border-b border-border pb-3 print:flex">
        <Logo />
        <span className="text-xs text-muted">AI-generated explanation</span>
      </div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge tone="success"><CheckCircle2 className="h-3 w-3" aria-hidden="true" />Analysis complete</Badge>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-primary sm:text-3xl">{result.documentType}</h1>
          <dl className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted">
            {result.sender && <div className="flex gap-1.5"><dt>From:</dt><dd className="font-medium text-foreground">{result.sender}</dd></div>}
            <div className="flex gap-1.5"><dt>Original language:</dt><dd className="font-medium text-foreground">{result.originalLanguage}</dd></div>
            <div className="flex gap-1.5"><dt>Explained in:</dt><dd className="font-medium text-foreground">{result.outputLanguage}</dd></div>
          </dl>
        </div>
        <div className="flex flex-wrap gap-2 print:hidden">
          <CopyButton id="all" text={fullReportText(result, response)} label="Copy all" />
          <DownloadMenu result={result} response={response} />
          <Button onClick={onNew}><RefreshCw className="h-4 w-4" aria-hidden="true" />Analyze another</Button>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-3 border-t border-border pt-4 print:hidden sm:flex-row sm:items-end">
        <LanguageSelector value={target} onChange={setTarget} disabled={busy} label="Explain again in another language" />
        <Button variant="secondary" className="h-11" disabled={busy || target === resultLanguage} onClick={() => onRerun(target)}>
          {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Languages className="h-4 w-4" aria-hidden="true" />}
          Re-run analysis
        </Button>
        <p className="text-xs text-muted sm:max-w-xs">This runs a new analysis of the same document. It does not translate this result.</p>
      </div>
    </Card>
  );
}
