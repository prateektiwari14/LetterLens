import { ShieldCheck } from "lucide-react";

export function PrivacyNotice() {
  return (
    <div className="flex gap-3 rounded-xl border border-teal-200 bg-teal-50/70 p-4 text-sm text-teal-950">
      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
      <p>
        Your document is processed by LetterLens using its configured AI service. The document text is sent to
        Azure AI Foundry for analysis. Documents are not stored in a LetterLens document database.
      </p>
    </div>
  );
}
