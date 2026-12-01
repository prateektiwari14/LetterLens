"use client";

import { AnalysisLoading } from "@/components/AnalysisLoading";
import { AnalysisResults } from "@/components/AnalysisResults";
import { DocumentWorkspace } from "@/components/DocumentWorkspace";
import { ErrorMessage } from "@/components/ErrorMessage";
import { useAnalysis } from "@/hooks/useAnalysis";
import { CalendarClock, ListChecks, MessageSquareText, ScrollText, Sparkles } from "lucide-react";

const QUESTIONS = [
  { icon: ScrollText, text: "What is this document about?" },
  { icon: Sparkles, text: "What does it mean for me?" },
  { icon: ListChecks, text: "Is there anything I need to do?" },
  { icon: CalendarClock, text: "Are there important dates or deadlines?" },
  { icon: MessageSquareText, text: "How should I respond?" },
];

export default function HomePage() {
  const { status, error, cancel, dismissError, analyze } = useAnalysis();

  if (status === "done") return <AnalysisResults />;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-primary sm:text-4xl">
          Understand your documents. Know what to do next.
        </h1>
        <p className="mt-3 text-base text-muted sm:text-lg">
          Upload a document and let LetterLens explain it in simple language, highlight important deadlines and help you decide your next step.
        </p>
      </div>

      {status === "loading" ? (
        <AnalysisLoading onCancel={cancel} />
      ) : (
        <div className="space-y-4">
          {status === "error" && error && <ErrorMessage error={error} onRetry={() => analyze()} onDismiss={dismissError} />}
          <DocumentWorkspace />
          <section aria-labelledby="questions-heading" className="pt-4">
            <h2 id="questions-heading" className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">
              LetterLens helps you answer
            </h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {QUESTIONS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3 rounded-xl border border-border bg-white px-4 py-3 text-sm">
                  <Icon className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  {text}
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </div>
  );
}
