"use client";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

const MESSAGES = [
  "Reading your document…",
  "Identifying the important information…",
  "Looking for dates and things you may need to do…",
  "Writing your explanation in plain language…",
];

export function AnalysisLoading({ onCancel }: { onCancel: () => void }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setIndex((i) => Math.min(i + 1, MESSAGES.length - 1)), 6000);
    return () => clearInterval(t);
  }, []);

  return (
    <Card className="ll-fade-in text-center" aria-live="polite" aria-busy="true">
      <div className="mx-auto flex max-w-md flex-col items-center py-6">
        <Loader2 className="h-10 w-10 animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />
        <h2 className="mt-5 text-xl font-semibold" role="status">{MESSAGES[index]}</h2>
        <p className="mt-2 text-sm text-muted">
          The AI is reading your document and picking out what matters. This usually takes up to a minute, so please keep this tab open.
        </p>
        <Button variant="secondary" className="mt-6" onClick={onCancel}>Cancel</Button>
      </div>
    </Card>
  );
}
