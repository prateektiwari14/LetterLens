"use client";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { useAnalysis } from "@/hooks/useAnalysis";
import { detectFileType } from "@/lib/validation";
import { Loader2 } from "lucide-react";

// The backend does not stream progress, so no per-stage or percentage progress is shown.
function describe(file: File | null, mode: "file" | "text"): { title: string; detail: string } {
  if (mode === "text" || !file) {
    return { title: "Analysing your document with AI…", detail: "The AI is picking out what matters in your text." };
  }
  if (detectFileType(file)?.isImage) {
    return {
      title: "Reading your image and analysing it…",
      detail: "OCR is used to extract the text from your image, then the AI analyses it.",
    };
  }
  return {
    title: "Reading your document and analysing it…",
    detail: "Embedded PDF text is used where available. OCR is applied only to pages that need it, then the AI analyses the text.",
  };
}

export function AnalysisLoading({ onCancel }: { onCancel: () => void }) {
  const { file, mode } = useAnalysis();
  const { title, detail } = describe(file, mode);

  return (
    <Card className="ll-fade-in text-center" aria-live="polite" aria-busy="true">
      <div className="mx-auto flex max-w-md flex-col items-center py-6">
        <Loader2 className="h-10 w-10 animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />
        <h2 className="mt-5 text-xl font-semibold" role="status">{title}</h2>
        <p className="mt-2 text-sm text-muted">
          {detail} Scanned documents can take up to a minute, so please keep this tab open.
        </p>
        <Button variant="secondary" className="mt-6" onClick={onCancel}>Cancel</Button>
      </div>
    </Card>
  );
}
