"use client";

import { AnalysisLoading } from "@/components/AnalysisLoading";
import { ChatInterface } from "@/components/ChatInterface";
import { DocumentWorkspace } from "@/components/DocumentWorkspace";
import { ErrorMessage } from "@/components/ErrorMessage";
import { Button } from "@/components/ui/Button";
import { useAnalysis } from "@/hooks/useAnalysis";
import { useChat } from "@/hooks/useChat";

export default function AskPage() {
  const { status, result, error, cancel, dismissError, analyze, reset } = useAnalysis();
  const { clear } = useChat();

  if (status === "done" && result) {
    if (!result.documentText) {
      return (
        <div className="mx-auto max-w-3xl">
          <ErrorMessage
            title="This document can't be used for questions"
            message="The analysis did not include the document text, so questions can't be answered. Please upload the document again."
          >
            <div className="mt-4">
              <Button size="sm" onClick={() => { reset(); clear(); }}>Start again</Button>
            </div>
          </ErrorMessage>
        </div>
      );
    }
    return <ChatInterface />;
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold tracking-tight text-primary sm:text-4xl">Ask your document</h1>
        <p className="mt-3 text-base text-muted sm:text-lg">
          Upload a document, scan or photo, or paste its text. LetterLens reads it first, then you can ask questions about it in a conversation.
        </p>
      </div>
      {status === "loading" ? (
        <AnalysisLoading onCancel={cancel} />
      ) : (
        <div className="space-y-4">
          {status === "error" && error && <ErrorMessage error={error} onRetry={() => analyze()} onDismiss={dismissError} />}
          <DocumentWorkspace />
        </div>
      )}
    </div>
  );
}
