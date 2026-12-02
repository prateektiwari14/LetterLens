// Mirrors LetterLens.Api Models/Responses (JSON is camelCase).

export type Level = "high" | "medium" | "low";

export interface ImportantDate {
  description: string;
  date: string | null;
  originalDateText: string | null;
  evidence: string | null;
  pageNumber: number | null;
  confidence: Level;
  dateType: string | null;
  confidenceNote: string | null;
  needsVerification: boolean;
}

export interface ActionItem {
  description: string;
  deadline: string | null;
  evidence: string | null;
  pageNumber: number | null;
  priority: Level;
  reason: string | null;
  actionType: ActionType;
  dueDate: string | null;
}

export type ActionType = "ExplicitRequirement" | "SuggestedAction";

export type ConsequenceKind = "Stated" | "PossibleImplication";

export interface Consequence {
  description: string;
  evidence: string | null;
  kind: ConsequenceKind | null;
  pageNumber: number | null;
}

export interface EvidenceReference {
  pageNumber: number | null;
  excerpt: string;
}

export interface PageExtractionInfo {
  pageNumber: number;
  method: string;
  confidence: number | null;
  lowConfidence: boolean;
  characterCount: number;
}

/** method is "PdfText", "OCR" or "Mixed". Contains no document content. */
export interface ExtractionInfo {
  method: string;
  pageCount: number;
  pages: PageExtractionInfo[];
  warnings: string[];
}

/** kind is "ExplicitRequirement", "Request", "Condition" or "Recommendation". Only ExplicitRequirement is stated by the document. */
export interface ConditionOrObligation {
  description: string;
  kind: string | null;
  evidence: string | null;
  pageNumber: number | null;
}

export interface AnalysisResult {
  documentType: string;
  sender: string | null;
  originalLanguage: string;
  outputLanguage: string;
  summary: string;
  explanation: string;
  importantDates: ImportantDate[];
  actionItems: ActionItem[];
  consequences: Consequence[];
  suggestedNextStep: string | null;
  suggestedResponse: string | null;
  uncertainties: string[];
  disclaimer: string;
  recipient: string | null;
  attentionLevel: Level | null;
  requiresAction: boolean;
  evidenceReferences: EvidenceReference[];
  extraction: ExtractionInfo | null;
  keyInformation: string[];
  conditionsAndObligations: ConditionOrObligation[];
  /** Extracted text with [Page N] markers; kept in memory only and sent to the ask/compare endpoints. */
  documentText: string | null;
}

export type InputMode = "file" | "text";

export interface AnalysisInput {
  mode: InputMode;
  file: File | null;
  text: string;
  language: LanguageCode;
}

export type LanguageCode = "en" | "nl" | "de" | "fr" | "es" | "hi";
