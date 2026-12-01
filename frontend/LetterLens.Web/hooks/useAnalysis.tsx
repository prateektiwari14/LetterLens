"use client";

import { analyzeDocument } from "@/services/analysisApi";
import { ApiError } from "@/types/apiErrors";
import type { AnalysisInput, AnalysisResult, InputMode, LanguageCode } from "@/types/analysis";
import { validateInput } from "@/lib/validation";
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";

export type Status = "idle" | "loading" | "done" | "error";

interface AnalysisContextValue {
  mode: InputMode;
  file: File | null;
  text: string;
  language: LanguageCode;
  status: Status;
  result: AnalysisResult | null;
  /** Language the current result was requested in. */
  resultLanguage: LanguageCode | null;
  error: ApiError | null;
  inputError: string | null;
  hasInput: boolean;
  setMode: (m: InputMode) => void;
  setFile: (f: File | null) => void;
  setText: (t: string) => void;
  setLanguage: (l: LanguageCode) => void;
  analyze: (languageOverride?: LanguageCode) => Promise<void>;
  cancel: () => void;
  /** Clears the result and returns to the workspace, keeping the input. */
  dismissError: () => void;
  /** Clears everything (input and result). */
  reset: () => void;
}

const AnalysisContext = createContext<AnalysisContextValue | null>(null);

// Everything lives in React memory only; nothing is written to storage.
export function AnalysisProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<InputMode>("file");
  const [file, setFileState] = useState<File | null>(null);
  const [text, setTextState] = useState("");
  const [language, setLanguageState] = useState<LanguageCode>("en");
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [resultLanguage, setResultLanguage] = useState<LanguageCode | null>(null);
  const [error, setError] = useState<ApiError | null>(null);
  const [inputError, setInputError] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const busyRef = useRef(false);

  const setMode = useCallback((m: InputMode) => {
    setModeState(m);
    setInputError(null);
  }, []);
  const setFile = useCallback((f: File | null) => {
    setFileState(f);
    setInputError(null);
  }, []);
  const setText = useCallback((t: string) => {
    setTextState(t);
    setInputError(null);
  }, []);

  const analyze = useCallback(
    async (languageOverride?: LanguageCode) => {
      if (busyRef.current) return;
      const lang = languageOverride ?? language;
      const input: AnalysisInput = { mode, file, text, language: lang };
      const problem = validateInput(input);
      if (problem) {
        setInputError(problem);
        return;
      }

      busyRef.current = true;
      const controller = new AbortController();
      controllerRef.current = controller;
      setLanguageState(lang);
      setStatus("loading");
      setError(null);
      setInputError(null);

      try {
        const data = await analyzeDocument(input, controller.signal);
        setResult(data);
        setResultLanguage(lang);
        setStatus("done");
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          setStatus(result ? "done" : "idle");
        } else {
          setError(
            err instanceof ApiError
              ? err
              : new ApiError({ kind: "server", title: "Something went wrong", message: "An unexpected error occurred. Please try again." }),
          );
          setStatus("error");
        }
      } finally {
        busyRef.current = false;
        controllerRef.current = null;
      }
    },
    [mode, file, text, language, result],
  );

  const cancel = useCallback(() => controllerRef.current?.abort(), []);

  const dismissError = useCallback(() => {
    setError(null);
    setStatus(result ? "done" : "idle");
  }, [result]);

  const reset = useCallback(() => {
    controllerRef.current?.abort();
    setFileState(null);
    setTextState("");
    setModeState("file");
    setResult(null);
    setResultLanguage(null);
    setError(null);
    setInputError(null);
    setStatus("idle");
  }, []);

  const value = useMemo<AnalysisContextValue>(
    () => ({
      mode, file, text, language, status, result, resultLanguage, error, inputError,
      hasInput: mode === "file" ? file !== null : text.trim().length > 0,
      setMode, setFile, setText, setLanguage: setLanguageState, analyze, cancel, dismissError, reset,
    }),
    [mode, file, text, language, status, result, resultLanguage, error, inputError, setMode, setFile, setText, analyze, cancel, dismissError, reset],
  );

  return <AnalysisContext.Provider value={value}>{children}</AnalysisContext.Provider>;
}

export function useAnalysis(): AnalysisContextValue {
  const ctx = useContext(AnalysisContext);
  if (!ctx) throw new Error("useAnalysis must be used within AnalysisProvider");
  return ctx;
}
