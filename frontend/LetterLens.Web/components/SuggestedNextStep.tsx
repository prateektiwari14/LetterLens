import { CopyButton } from "@/components/CopyButton";
import { Card, CardHeader } from "@/components/ui/Card";
import { Compass } from "lucide-react";

export function SuggestedNextStep({ step }: { step: string | null }) {
  if (!step) return null;
  return (
    <Card className="border-teal-200 bg-teal-50/60" aria-labelledby="next-h">
      <CardHeader
        id="next-h"
        icon={<Compass className="h-4 w-4" />}
        title="Suggested next step"
        description="Something to consider doing after reading this"
        action={<CopyButton id="next" text={step} label="Copy" />}
      />
      <p className="text-base leading-7 text-teal-950">{step}</p>
    </Card>
  );
}
