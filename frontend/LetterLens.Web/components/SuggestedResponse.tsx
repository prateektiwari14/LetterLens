"use client";

import { CopyButton } from "@/components/CopyButton";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { MessageSquareText, RotateCcw, TextSelect } from "lucide-react";
import { useRef } from "react";

export function SuggestedResponse({
  original,
  value,
  onChange,
}: {
  original: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const edited = value !== original;

  return (
    <Card aria-labelledby="resp-h">
      <CardHeader
        id="resp-h"
        icon={<MessageSquareText className="h-4 w-4" />}
        title="Suggested response"
        description="A draft you can edit. It has not been sent to anyone."
      />
      <label htmlFor="response-draft" className="sr-only">Editable draft response</label>
      <textarea
        id="response-draft"
        ref={ref}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        rows={10}
        className="print:hidden w-full resize-y rounded-xl border border-border bg-white p-4 text-sm leading-relaxed"
      />
      <p className="hidden whitespace-pre-line text-sm print:block">{value}</p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 print:hidden">
        <p className="text-xs text-muted">{value.length.toLocaleString()} characters{edited ? " · edited" : ""}</p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => { ref.current?.focus(); ref.current?.select(); }}>
            <TextSelect className="h-4 w-4" aria-hidden="true" />
            Select text
          </Button>
          <Button size="sm" variant="secondary" disabled={!edited} onClick={() => onChange(original)}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Reset to AI suggestion
          </Button>
          <CopyButton id="response" text={value} label="Copy response" />
        </div>
      </div>
      <p className="mt-3 text-xs text-muted">
        This is only a starting point written by AI. Review it carefully and adapt it before you use it. LetterLens does not send messages.
      </p>
    </Card>
  );
}
