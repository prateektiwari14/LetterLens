import { postForm } from "@/services/apiClient";
import { ApiError } from "@/types/apiErrors";
import type {
  ActionItem,
  AnalysisInput,
  ConditionOrObligation,
  AnalysisResult,
  Consequence,
  EvidenceReference,
  ExtractionInfo,
  ImportantDate,
  Level,
} from "@/types/analysis";

const LEVELS: Level[] = ["high", "medium", "low"];

function unexpected(): ApiError {
  return new ApiError({
    kind: "unexpected-response",
    title: "Unexpected response",
    message: "The analysis came back in an unexpected format. Please try again.",
  });
}

export const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);
const level = (v: unknown): Level => (LEVELS.includes(v as Level) ? (v as Level) : "low");
export const page = (v: unknown): number | null => (typeof v === "number" && Number.isInteger(v) && v > 0 ? v : null);
export const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const optLevel = (v: unknown): Level | null => {
  const s = typeof v === "string" ? v.trim().toLowerCase() : "";
  return LEVELS.includes(s as Level) ? (s as Level) : null;
};
export const strings = (v: unknown): string[] => arr(v).filter((u): u is string => typeof u === "string" && u.trim() !== "");

export function adaptExtraction(v: unknown): ExtractionInfo | null {
  if (typeof v !== "object" || v === null) return null;
  const o = v as Record<string, unknown>;
  const method = str(o.method);
  if (!method) return null;
  return {
    method,
    pageCount: typeof o.pageCount === "number" ? o.pageCount : 0,
    pages: arr(o.pages).flatMap((p) => {
      const q = p as Record<string, unknown>;
      const n = page(q?.pageNumber);
      return n
        ? [{
            pageNumber: n,
            method: str(q.method) ?? "",
            confidence: typeof q.confidence === "number" ? q.confidence : null,
            lowConfidence: q.lowConfidence === true,
            characterCount: typeof q.characterCount === "number" ? q.characterCount : 0,
          }]
        : [];
    }),
    warnings: strings(o.warnings),
  };
}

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
          dateType: str(o.dateType),
          confidenceNote: str(o.confidenceNote),
          needsVerification: o.needsVerification === true,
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
          reason: str(o.reason),
          actionType: o.actionType === "ExplicitRequirement" ? "ExplicitRequirement" : "SuggestedAction",
          dueDate: str(o.dueDate),
        }]
      : [];
  });

  const consequences: Consequence[] = arr(r.consequences).flatMap((c) => {
    const o = c as Record<string, unknown>;
    const description = str(o?.description);
    return description
      ? [{
          description,
          evidence: str(o.evidence),
          kind: o.kind === "Stated" || o.kind === "PossibleImplication" ? o.kind : null,
          pageNumber: page(o.pageNumber),
        }]
      : [];
  });

  const evidenceReferences: EvidenceReference[] = arr(r.evidenceReferences).flatMap((e) => {
    const o = e as Record<string, unknown>;
    const excerpt = str(o?.excerpt);
    return excerpt ? [{ pageNumber: page(o.pageNumber), excerpt }] : [];
  });

  const conditionsAndObligations: ConditionOrObligation[] = arr(r.conditionsAndObligations).flatMap((c) => {
    const o = c as Record<string, unknown>;
    const description = str(o?.description);
    return description
      ? [{ description, kind: str(o.kind), evidence: str(o.evidence), pageNumber: page(o.pageNumber) }]
      : [];
  });

  return {
    keyInformation: strings(r.keyInformation),
    conditionsAndObligations,
    documentText: str(r.documentText),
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
    uncertainties: strings(r.uncertainties),
    disclaimer: str(r.disclaimer) ?? "This explanation is AI-generated and is not legal, tax or financial advice.",
    recipient: str(r.recipient),
    attentionLevel: optLevel(r.attentionLevel),
    requiresAction: r.requiresAction === true,
    evidenceReferences,
    extraction: adaptExtraction(r.extraction),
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
