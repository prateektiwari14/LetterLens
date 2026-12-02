import { ShieldCheck } from "lucide-react";

export function PrivacyNotice() {
  return (
    <div className="flex gap-3 rounded-xl border border-teal-200 bg-teal-50/70 p-4 text-sm text-teal-950">
      <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
      <p>
        Your document is processed by LetterLens only to analyse it. Uploaded files are sent to Azure AI Document
        Intelligence for OCR when text needs to be read from a scan or image, and the extracted text is sent to
        Azure AI Foundry for analysis. Documents and results are not stored by LetterLens.
      </p>
    </div>
  );
}
