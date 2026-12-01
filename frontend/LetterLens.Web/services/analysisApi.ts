import { postForm } from "@/services/apiClient";
import { ApiError } from "@/types/apiErrors";
import type { ActionItem, AnalysisInput, AnalysisResult, Consequence, ImportantDate, Level } from "@/types/analysis";

const LEVELS: Level[] = ["high", "medium", "low"];

function unexpected(): ApiError {
  return new ApiError({
    kind: "unexpected-response",
    title: "Unexpected response",
    message: "The analysis came back in an unexpected format. Please try again.",
  });
}

const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);
const level = (v: unknown): Level => (LEVELS.includes(v as Level) ? (v as Level) : "low");
const page = (v: unknown): number | null => (typeof v === "number" && Number.isInteger(v) && v > 0 ? v : null);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);

/** Defensive adapter: guarantees the shape the UI relies on without altering the backend contract. */
export function adaptAnalysis(raw: unknown): AnalysisResult {
  if (typeof raw !== "object" || raw === null) throw unexpected();
  const r = raw as Record<string, unknown>;
  const summary = str(r.summary);
  const explanation = str(r.explanation);
  if (!summary || !explanation) throw unexpected();

  const dates: ImportantDate[] = arr(r.importantDates).flatMap((d) => {
    const o = d as Record<string, unknown>;
    const description = str(o?.description);
    return description
      ? [{
          description,
          date: str(o.date),
          originalDateText: str(o.originalDateText),
          evidence: str(o.evidence),
          pageNumber: page(o.pageNumber),
          confidence: level(o.confidence),
        }]
      : [];
  });

  const actions: ActionItem[] = arr(r.actionItems).flatMap((a) => {
    const o = a as Record<string, unknown>;
    const description = str(o?.description);
    return description
      ? [{
          description,
          deadline: str(o.deadline),
          evidence: str(o.evidence),
          pageNumber: page(o.pageNumber),
          priority: level(o.priority),
        }]
      : [];
  });

  const consequences: Consequence[] = arr(r.consequences).flatMap((c) => {
    const o = c as Record<string, unknown>;
    const description = str(o?.description);
    return description ? [{ description, evidence: str(o.evidence) }] : [];
  });

  return {
    documentType: str(r.documentType) ?? "Document",
    sender: str(r.sender),
    originalLanguage: str(r.originalLanguage) ?? "Unknown",
    outputLanguage: str(r.outputLanguage) ?? "",
    summary,
    explanation,
    importantDates: dates,
    actionItems: actions,
    consequences,
    suggestedNextStep: str(r.suggestedNextStep),
    suggestedResponse: str(r.suggestedResponse),
    uncertainties: arr(r.uncertainties).filter((u): u is string => typeof u === "string" && u.trim() !== ""),
    disclaimer: str(r.disclaimer) ?? "This explanation is AI-generated and is not legal, tax or financial advice.",
  };
}

export async function analyzeDocument(input: AnalysisInput, signal: AbortSignal): Promise<AnalysisResult> {
  const form = new FormData();
  if (input.mode === "file" && input.file) form.append("File", input.file);
  else form.append("Text", input.text);
  form.append("OutputLanguage", input.language);

  const raw = await postForm<unknown>("/api/analysis", form, signal);
  return adaptAnalysis(raw);
}
