"use client";

import { FormattedText } from "@/components/FormattedText";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { CopyButton } from "@/components/CopyButton";
import { BookOpenText, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";

export function DocumentMeaning({ summary, explanation }: { summary: string; explanation: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Card aria-labelledby="meaning-h">
      <CardHeader
        id="meaning-h"
        icon={<BookOpenText className="h-4 w-4" />}
        title="What this document means"
        description="In plain language"
        action={<CopyButton id="meaning" text={`${summary}\n\n${explanation}`} label="Copy" />}
      />
      <p className="text-lg leading-8 text-foreground">{summary}</p>
      <div id="meaning-detail" className={open ? "mt-4 border-t border-border pt-4" : "hidden print:mt-4 print:block"}>
        <FormattedText text={explanation} />
      </div>
      <Button
        variant="ghost"
        size="sm"
        className="mt-3 print:hidden"
        aria-expanded={open}
        aria-controls="meaning-detail"
        onClick={() => setOpen((o) => !o)}
      >
        {open ? <ChevronUp className="h-4 w-4" aria-hidden="true" /> : <ChevronDown className="h-4 w-4" aria-hidden="true" />}
        {open ? "Hide detailed explanation" : "Show detailed explanation"}
      </Button>
    </Card>
  );
}

