"use client";

import { validateFile } from "@/lib/validation";
import { compareDocuments, extractDocument } from "@/services/documentsApi";
import { ApiError } from "@/types/apiErrors";
import type { LanguageCode } from "@/types/analysis";
import type { ComparisonResult, ExtractedDocument } from "@/types/interaction";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";

export const MIN_DOCUMENTS = 2;
export const MAX_DOCUMENTS = 3;

export interface CompareDocument {
  id: string;
  file: File;
  status: "processing" | "ready" | "error";
  extracted: ExtractedDocument | null;
  error: string | null;
}

export type CompareStatus = "idle" | "comparing" | "done" | "error";

interface CompareContextValue {
  docs: CompareDocument[];
  readyCount: number;
  canCompare: boolean;
  language: LanguageCode;
  status: CompareStatus;
  result: ComparisonResult | null;
  error: ApiError | null;
  notice: string | null;
  setLanguage: (l: LanguageCode) => void;
  addFiles: (files: File[]) => void;
  replaceFile: (id: string, file: File) => void;
  removeFile: (id: string) => void;
  compare: () => Promise<void>;
  cancel: () => void;
  backToDocuments: () => void;
  clear: () => void;
}

const CompareContext = createContext<CompareContextValue | null>(null);

let counter = 0;
const nextId = () => `d${++counter}`;

function describe(err: unknown): string {
  if (err instanceof ApiError) return `${err.title}. ${err.message}`;
  return "We couldn't read this document. Please try again.";
}

// Documents, extracted text and results live in React memory only.
export function CompareProvider({ children }: { children: ReactNode }) {
  const [docs, setDocs] = useState<CompareDocument[]>([]);
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [status, setStatus] = useState<CompareStatus>("idle");
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const extractControllers = useRef(new Map<string, AbortController>());
  const compareController = useRef<AbortController | null>(null);

  const invalidate = useCallback(() => {
    compareController.current?.abort();
    setResult(null);
    setError(null);
    setStatus("idle");
  }, []);

  const startExtraction = useCallback((id: string, file: File) => {
    const controller = new AbortController();
    extractControllers.current.set(id, controller);
    extractDocument(file, controller.signal)
      .then((extracted) => {
        setDocs((d) => d.map((x) => (x.id === id ? { ...x, status: "ready", extracted, error: null } : x)));
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setDocs((d) => d.map((x) => (x.id === id ? { ...x, status: "error", extracted: null, error: describe(err) } : x)));
      })
      .finally(() => extractControllers.current.delete(id));
  }, []);

  const addFiles = useCallback(
    (files: File[]) => {
      setNotice(null);
      if (files.length === 0) return;
      const room = MAX_DOCUMENTS - docs.length;
      if (room <= 0) {
        setNotice(`You can compare at most ${MAX_DOCUMENTS} documents. Remove one to add another.`);
        return;
      }
      const accepted: CompareDocument[] = [];
      const problems: string[] = [];
      for (const file of files.slice(0, room)) {
        const problem = validateFile(file);
        if (problem) problems.push(`${file.name}: ${problem}`);
        else accepted.push({ id: nextId(), file, status: "processing", extracted: null, error: null });
      }
      if (files.length > room) problems.push(`Only ${MAX_DOCUMENTS} documents can be compared; the extra files were ignored.`);
      if (problems.length) setNotice(problems.join(" "));
      if (accepted.length === 0) return;
      invalidate();
      setDocs((d) => [...d, ...accepted]);
      accepted.forEach((a) => startExtraction(a.id, a.file));
    },
    [docs.length, invalidate, startExtraction],
  );

  const replaceFile = useCallback(
    (id: string, file: File) => {
      const problem = validateFile(file);
      if (problem) {
        setNotice(`${file.name}: ${problem}`);
        return;
      }
      setNotice(null);
      extractControllers.current.get(id)?.abort();
      invalidate();
      setDocs((d) => d.map((x) => (x.id === id ? { id, file, status: "processing", extracted: null, error: null } : x)));
      startExtraction(id, file);
    },
    [invalidate, startExtraction],
  );

  const removeFile = useCallback(
    (id: string) => {
      extractControllers.current.get(id)?.abort();
      extractControllers.current.delete(id);
      setNotice(null);
      invalidate();
      setDocs((d) => d.filter((x) => x.id !== id));
    },
    [invalidate],
  );

  const readyCount = docs.filter((d) => d.status === "ready").length;
  const canCompare = readyCount >= MIN_DOCUMENTS && docs.every((d) => d.status !== "processing");

  const compare = useCallback(async () => {
    if (compareController.current) return;
    const ready = docs.filter((d) => d.status === "ready" && d.extracted);
    if (ready.length < MIN_DOCUMENTS) {
      setError(new ApiError({ kind: "validation", title: "Add more documents", message: "Add at least two documents that were read successfully to compare." }));
      setStatus("error");
      return;
    }
    const controller = new AbortController();
    compareController.current = controller;
    setStatus("comparing");
    setError(null);
    try {
      const data = await compareDocuments(
        ready.map((d) => ({
          documentName: d.file.name,
          documentText: d.extracted!.documentText,
          extraction: d.extracted!.extraction,
        })),
        language,
        controller.signal,
      );
      setResult(data);
      setStatus("done");
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        setStatus("idle");
      } else {
        setError(
          err instanceof ApiError
            ? err
            : new ApiError({ kind: "server", title: "Something went wrong", message: "An unexpected error occurred. Please try again." }),
        );
        setStatus("error");
      }
    } finally {
      compareController.current = null;
    }
  }, [docs, language]);

  const cancel = useCallback(() => compareController.current?.abort(), []);

  const backToDocuments = useCallback(() => {
    setResult(null);
    setError(null);
    setStatus("idle");
  }, []);

  const clear = useCallback(() => {
    extractControllers.current.forEach((c) => c.abort());
    extractControllers.current.clear();
    compareController.current?.abort();
    setDocs([]);
    setResult(null);
    setError(null);
    setNotice(null);
    setStatus("idle");
  }, []);

  const value = useMemo(
    () => ({
      docs, readyCount, canCompare, language, status, result, error, notice,
      setLanguage, addFiles, replaceFile, removeFile, compare, cancel, backToDocuments, clear,
    }),
    [docs, readyCount, canCompare, language, status, result, error, notice, addFiles, replaceFile, removeFile, compare, cancel, backToDocuments, clear],
  );
  return <CompareContext.Provider value={value}>{children}</CompareContext.Provider>;
}

export function useCompare(): CompareContextValue {
  const ctx = useContext(CompareContext);
  if (!ctx) throw new Error("useCompare must be used within CompareProvider");
  return ctx;
}
