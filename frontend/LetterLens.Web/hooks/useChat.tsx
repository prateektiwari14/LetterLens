"use client";

import { useAnalysis } from "@/hooks/useAnalysis";
import { askQuestion } from "@/services/documentsApi";
import { ApiError } from "@/types/apiErrors";
import type { AnalysisResult } from "@/types/analysis";
import type { ChatMessage, ConversationTurn } from "@/types/interaction";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

export const MAX_QUESTION_CHARACTERS = 2_000;
const MAX_HISTORY_MESSAGES = 10;

interface ChatContextValue {
  messages: ChatMessage[];
  sending: boolean;
  documentName: string | null;
  /** The extracted text the conversation is about; null when no usable document is loaded. */
  documentText: string | null;
  send: (question: string) => Promise<void>;
  cancel: () => void;
  clear: () => void;
}

const ChatContext = createContext<ChatContextValue | null>(null);

let counter = 0;
const nextId = () => `m${++counter}`;

// Conversation lives in React memory only and is tied to one analysis result:
// a new, cleared or replaced document yields a different result object, so old messages never carry over.
export function ChatProvider({ children }: { children: ReactNode }) {
  const { result, file, mode, language } = useAnalysis();
  const [state, setState] = useState<{ source: AnalysisResult; messages: ChatMessage[] } | null>(null);
  const [sendingSource, setSendingSource] = useState<AnalysisResult | null>(null);
  const controllerRef = useRef<AbortController | null>(null);

  const messages = useMemo(() => (state && state.source === result ? state.messages : []), [state, result]);
  const sending = sendingSource !== null && sendingSource === result;
  const documentText = result?.documentText ?? null;
  const documentName = result ? (mode === "file" && file ? file.name : "Pasted text") : null;

  const send = useCallback(
    async (question: string) => {
      const q = question.trim();
      if (!result || !documentText || !q || controllerRef.current) return;

      const history: ConversationTurn[] = messages
        .filter((m) => !m.failed)
        .slice(-MAX_HISTORY_MESSAGES)
        .map((m) => ({ role: m.role, content: m.content }));

      const append = (extra: ChatMessage) =>
        setState((prev) => ({ source: result, messages: [...(prev && prev.source === result ? prev.messages : []), extra] }));

      append({ id: nextId(), role: "user", content: q });
      const controller = new AbortController();
      controllerRef.current = controller;
      setSendingSource(result);

      try {
        const answer = await askQuestion(
          { documentText, documentName: documentName ?? "Document", question: q, conversationHistory: history, outputLanguage: language },
          controller.signal,
        );
        append({
          id: nextId(),
          role: "assistant",
          content: answer.answer,
          sufficientInformation: answer.sufficientInformation,
          evidence: answer.evidenceReferences,
          uncertainties: answer.uncertainties,
        });
      } catch (err) {
        if (!(err instanceof DOMException && err.name === "AbortError")) {
          const message = err instanceof ApiError ? `${err.title}. ${err.message}` : "Something went wrong. Please try again.";
          append({ id: nextId(), role: "assistant", content: message, failed: true });
        }
      } finally {
        controllerRef.current = null;
        setSendingSource(null);
      }
    },
    [result, documentText, documentName, messages, language],
  );

  const cancel = useCallback(() => controllerRef.current?.abort(), []);

  useEffect(() => () => controllerRef.current?.abort(), [result]);

  const clear = useCallback(() => {
    controllerRef.current?.abort();
    setState(null);
  }, []);

  const value = useMemo(
    () => ({ messages, sending, documentName, documentText, send, cancel, clear }),
    [messages, sending, documentName, documentText, send, cancel, clear],
  );
  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat(): ChatContextValue {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChat must be used within ChatProvider");
  return ctx;
}
