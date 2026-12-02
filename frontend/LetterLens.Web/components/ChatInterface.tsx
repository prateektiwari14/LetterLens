"use client";

import { CopyButton } from "@/components/CopyButton";
import { ConfirmationDialog } from "@/components/ConfirmationDialog";
import { ExtractionNotice } from "@/components/ExtractionNotice";
import { FormattedText } from "@/components/FormattedText";
import { PageBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useAnalysis } from "@/hooks/useAnalysis";
import { MAX_QUESTION_CHARACTERS, useChat } from "@/hooks/useChat";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "@/types/interaction";
import { AlertCircle, FileText, HelpCircle, Loader2, Quote, SendHorizontal, Square, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const SUGGESTED_QUESTIONS = [
  "What is this document about?",
  "Explain this in simpler language.",
  "What are the most important points?",
  "Is there a deadline?",
  "What documents are being requested?",
  "Can you explain paragraph two?",
  "Translate this section into Hindi.",
  "Draft a response to this letter.",
];

function AssistantMessage({ message }: { message: ChatMessage }) {
  if (message.failed) {
    return (
      <div role="alert" className="flex max-w-[85%] gap-2 rounded-2xl rounded-bl-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
        <p>{message.content}</p>
      </div>
    );
  }
  const evidence = message.evidence ?? [];
  const notFound = message.sufficientInformation === false;
  return (
    <div className="w-full max-w-[85%] rounded-2xl rounded-bl-md border border-border bg-white px-4 py-3 shadow-sm">
      {notFound && (
        <p className="mb-2 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <HelpCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>This document doesn&rsquo;t contain enough information to answer fully.</span>
        </p>
      )}
      <FormattedText text={message.content} />
      {evidence.length > 0 && (
        <div className="mt-3 border-t border-border pt-3">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted">
            <Quote className="h-3.5 w-3.5" aria-hidden="true" />
            Supporting passages
          </p>
          <ul className="space-y-2">
            {evidence.map((e, i) => (
              <li key={i} className="rounded-lg bg-slate-50 p-3 text-sm">
                <PageBadge page={e.pageNumber} />
                <p className={cn("italic text-slate-700", e.pageNumber && "mt-1")}>&ldquo;{e.excerpt}&rdquo;</p>
              </li>
            ))}
          </ul>
        </div>
      )}
      {(message.uncertainties ?? []).length > 0 && (
        <ul className="mt-3 list-disc space-y-1 pl-5 text-xs text-muted">
          {message.uncertainties!.map((u, i) => <li key={i}>{u}</li>)}
        </ul>
      )}
      <div className="mt-2 flex justify-end">
        <CopyButton id={message.id} text={message.content} label="Copy answer" variant="ghost" />
      </div>
    </div>
  );
}

export function ChatInterface() {
  const { result, mode, reset } = useAnalysis();
  const { messages, sending, documentName, send, cancel, clear } = useChat();
  const [draft, setDraft] = useState("");
  const [confirm, setConfirm] = useState<"clear" | "replace" | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ behavior: "smooth", block: "end" });
  }, [messages.length, sending]);

  const submit = (text: string) => {
    const q = text.trim();
    if (!q || sending) return;
    setDraft("");
    void send(q);
  };

  return (
    <div className="ll-fade-in mx-auto flex max-w-3xl flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-white p-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-primary" aria-hidden="true">
            <FileText className="h-5 w-5" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate font-semibold text-primary">{documentName}</h1>
            <p className="text-xs text-muted">Answers are based only on this document{result ? ` \u00b7 ${result.documentType}` : ""}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" disabled={messages.length === 0 && !sending} onClick={() => setConfirm("clear")}>
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Clear conversation
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setConfirm("replace")}>Use another document</Button>
        </div>
      </header>

      {mode === "file" && result && <ExtractionNotice extraction={result.extraction} />}

      <section aria-label="Conversation" className="min-h-[18rem] rounded-2xl border border-border bg-slate-50/60 p-4">
        {messages.length === 0 && !sending ? (
          <div className="py-4 text-center">
            <p className="font-medium">What would you like to know?</p>
            <p className="mt-1 text-sm text-muted">Ask anything about this document, or start with a suggestion.</p>
          </div>
        ) : (
          <ol className="space-y-4" aria-live="polite">
            {messages.map((m) => (
              <li key={m.id} className={cn("flex", m.role === "user" ? "justify-end" : "justify-start")}>
                {m.role === "user" ? (
                  <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-sm text-white">{m.content}</p>
                ) : (
                  <AssistantMessage message={m} />
                )}
              </li>
            ))}
            {sending && (
              <li className="flex items-center gap-2 text-sm text-muted" role="status">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Reading the document and preparing an answer…
              </li>
            )}
          </ol>
        )}
        <div ref={endRef} />
      </section>

      <div className="flex flex-wrap gap-2" aria-label="Suggested questions" role="group">
        {(messages.length === 0 ? SUGGESTED_QUESTIONS : SUGGESTED_QUESTIONS.slice(0, 4)).map((q) => (
          <button
            key={q}
            type="button"
            disabled={sending}
            onClick={() => submit(q)}
            className="rounded-full border border-border bg-white px-3 py-1.5 text-sm text-slate-700 hover:border-accent hover:text-primary disabled:opacity-50"
          >
            {q}
          </button>
        ))}
      </div>

      <form
        className="flex items-end gap-2 rounded-2xl border border-border bg-white p-2"
        onSubmit={(e) => { e.preventDefault(); submit(draft); }}
      >
        <label htmlFor="question" className="sr-only">Your question</label>
        <textarea
          id="question"
          rows={2}
          value={draft}
          maxLength={MAX_QUESTION_CHARACTERS}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              submit(draft);
            }
          }}
          placeholder="Ask a question about this document…"
          className="min-h-[3rem] flex-1 resize-none rounded-lg bg-transparent px-3 py-2 text-sm outline-none"
        />
        {sending ? (
          <Button variant="secondary" onClick={cancel} aria-label="Stop waiting for the answer">
            <Square className="h-4 w-4" aria-hidden="true" />
            Stop
          </Button>
        ) : (
          <Button type="submit" disabled={draft.trim().length === 0}>
            <SendHorizontal className="h-4 w-4" aria-hidden="true" />
            Send
          </Button>
        )}
      </form>
      <p className="text-xs text-muted">
        AI answers can be wrong, so check the original document for important details. This is not legal, tax or financial advice.
             </p>

      <ConfirmationDialog
        open={confirm !== null}
        title={confirm === "replace" ? "Use another document?" : "Clear this conversation?"}
        confirmLabel={confirm === "replace" ? "Discard document and conversation" : "Clear conversation"}
        onConfirm={() => {
          if (confirm === "replace") {
            reset();
          }
          clear();
          setConfirm(null);
        }}
        onCancel={() => setConfirm(null)}
      >
        {confirm === "replace"
          ? "The current document, its analysis and this conversation will be discarded. They cannot be recovered."
          : "All messages in this conversation will be removed. They cannot be recovered."}
      </ConfirmationDialog>
    </div>
  );
}
