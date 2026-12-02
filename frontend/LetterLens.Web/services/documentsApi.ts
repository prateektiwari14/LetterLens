import { adaptExtraction, arr, page, str, strings } from "@/services/analysisApi";
import { postForm, postJson } from "@/services/apiClient";
import { ApiError } from "@/types/apiErrors";
import type { EvidenceReference } from "@/types/analysis";
import type {
  AskQuestionRequest,
  AskQuestionResponse,
  ComparisonDocumentInput,
  ComparisonPoint,
  ComparisonResult,
  DifferenceCategory,
  DocumentDifference,
  DocumentExcerpt,
  ExtractedDocument,
} from "@/types/interaction";

const CATEGORIES: DifferenceCategory[] = [
  "AddedInformation",
  "MissingInformation",
  "ChangedDate",
  "ChangedAmount",
  "ChangedName",
  "ChangedTerms",
  "Other",
];

function unexpected(what: string): ApiError {
  return new ApiError({
    kind: "unexpected-response",
    title: "Unexpected response",
    message: `The ${what} came back in an unexpected format. Please try again.`,
  });
}

const record = (v: unknown): Record<string, unknown> => (typeof v === "object" && v !== null ? (v as Record<string, unknown>) : {});

function adaptEvidence(v: unknown): EvidenceReference[] {
  return arr(v).flatMap((e) => {
    const o = record(e);
    const excerpt = str(o.excerpt);
    return excerpt ? [{ pageNumber: page(o.pageNumber), excerpt }] : [];
  });
}

function adaptExcerpts(v: unknown): DocumentExcerpt[] {
  return arr(v).flatMap((e) => {
    const o = record(e);
    const excerpt = str(o.excerpt);
    return excerpt ? [{ document: str(o.document) ?? "", pageNumber: page(o.pageNumber), excerpt }] : [];
  });
}

export async function extractDocument(file: File, signal: AbortSignal): Promise<ExtractedDocument> {
  const form = new FormData();
  form.append("file", file);
  const raw = record(await postForm<unknown>("/api/documents/extract", form, signal));
  const documentText = str(raw.documentText);
  if (!documentText) {
    throw new ApiError({
      kind: "unprocessable",
      title: "We couldn't read this document",
      message: "No readable text was found. Try a clearer scan or photo.",
    });
  }
  return { documentName: str(raw.documentName) ?? file.name, documentText, extraction: adaptExtraction(raw.extraction) };
}

export function adaptAnswer(raw: unknown): AskQuestionResponse {
  const r = record(raw);
  const answer = str(r.answer);
  if (!answer) throw unexpected("answer");
  return {
    answer,
    sufficientInformation: r.sufficientInformation !== false,
    evidenceReferences: adaptEvidence(r.evidenceReferences),
    uncertainties: strings(r.uncertainties),
    outputLanguage: str(r.outputLanguage) ?? "",
    disclaimer: str(r.disclaimer) ?? "This answer is AI-generated and is not legal, tax or financial advice.",
  };
}

export async function askQuestion(request: AskQuestionRequest, signal: AbortSignal): Promise<AskQuestionResponse> {
  return adaptAnswer(await postJson<unknown>("/api/documents/ask", request, signal));
}

export function adaptComparison(raw: unknown): ComparisonResult {
  const r = record(raw);
  const overallSummary = str(r.overallSummary);
  if (!overallSummary) throw unexpected("comparison");

  const similarities: ComparisonPoint[] = arr(r.similarities).flatMap((s) => {
    const o = record(s);
    const description = str(o.description);
    return description ? [{ description, documents: strings(o.documents), evidence: adaptExcerpts(o.evidence) }] : [];
  });

  const differences: DocumentDifference[] = arr(r.differences).flatMap((d) => {
    const o = record(d);
    const description = str(o.description);
    if (!description) return [];
    return [
      {
        category: CATEGORIES.includes(o.category as DifferenceCategory) ? (o.category as DifferenceCategory) : "Other",
        description,
        documentsInvolved: strings(o.documentsInvolved),
        pageNumbers: arr(o.pageNumbers).flatMap((p) => {
          const n = page(p);
          return n ? [n] : [];
        }),
        excerpts: adaptExcerpts(o.excerpts),
        basis: str(o.basis) ?? "",
        significance: str(o.significance),
        potentiallySignificant: o.potentiallySignificant === true,
      },
    ];
  });

  return {
    overallSummary,
    comparedReliably: r.comparedReliably !== false,
    reliabilityNote: str(r.reliabilityNote),
    similarities,
    differences,
    potentiallySignificantChanges: strings(r.potentiallySignificantChanges),
    uncertainties: strings(r.uncertainties),
    documentNames: strings(r.documentNames),
    outputLanguage: str(r.outputLanguage) ?? "",
    disclaimer: str(r.disclaimer) ?? "This comparison is AI-generated. Differences are observations, not confirmed legal changes.",
  };
}

export async function compareDocuments(
  documents: ComparisonDocumentInput[],
  outputLanguage: string,
  signal: AbortSignal,
): Promise<ComparisonResult> {
  const raw = await postJson<unknown>("/api/documents/compare", { documents, outputLanguage }, signal);
  return adaptComparison(raw);
}
