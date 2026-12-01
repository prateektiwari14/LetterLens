import { FormattedText } from "@/components/FormattedText";
import { Card, CardHeader } from "@/components/ui/Card";
import { CopyButton } from "@/components/CopyButton";
import { BookOpenText, Zap } from "lucide-react";

export function SummaryCard({ summary }: { summary: string }) {
  return (
    <Card className="border-indigo-200 bg-gradient-to-br from-indigo-50/70 to-white" aria-labelledby="summary-h">
      <CardHeader
        id="summary-h"
        icon={<Zap className="h-4 w-4" />}
        title="At a glance"
        description="What this document is about"
        action={<CopyButton id="summary" text={summary} label="Copy summary" />}
      />
      <p className="text-lg leading-8 text-foreground">{summary}</p>
    </Card>
  );
}

export function ExplanationSection({ explanation }: { explanation: string }) {
  return (
    <Card aria-labelledby="explanation-h">
      <CardHeader
        id="explanation-h"
        icon={<BookOpenText className="h-4 w-4" />}
        title="In plain language"
        description="What this means for you"
        action={<CopyButton id="explanation" text={explanation} label="Copy explanation" />}
      />
      <FormattedText text={explanation} />
    </Card>
  );
}
