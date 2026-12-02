// Mirrors LetterLens.Api Models/Requests and Models/Responses for ask, extract and compare (JSON is camelCase).

import type { EvidenceReference, ExtractionInfo, LanguageCode } from "@/types/analysis";

export interface ConversationTurn {
  role: "user" | "assistant";
  content: string;
}

export interface AskQuestionRequest {
  documentText: string;
  documentName: string;
  question: string;
  conversationHistory: ConversationTurn[];
  outputLanguage: LanguageCode;
}

export interface AskQuestionResponse {
  answer: string;
  sufficientInformation: boolean;
  evidenceReferences: EvidenceReference[];
  uncertainties: string[];
  outputLanguage: string;
  disclaimer: string;
}

export interface ExtractedDocument {
  documentName: string;
  documentText: string;
  extraction: ExtractionInfo | null;
}

export interface ComparisonDocumentInput {
  documentName: string;
  documentText: string;
  extraction: ExtractionInfo | null;
}

export interface DocumentExcerpt {
  /** 1-based index or name of the document the excerpt comes from. */
  document: string;
  pageNumber: number | null;
  excerpt: string;
}

export interface ComparisonPoint {
  description: string;
  documents: string[];
  evidence: DocumentExcerpt[];
}

/** AddedInformation, MissingInformation, ChangedDate, ChangedAmount, ChangedName, ChangedTerms or Other. */
export type DifferenceCategory =
  | "AddedInformation"
  | "MissingInformation"
  | "ChangedDate"
  | "ChangedAmount"
  | "ChangedName"
  | "ChangedTerms"
  | "Other";

export interface DocumentDifference {
  category: DifferenceCategory;
  description: string;
  documentsInvolved: string[];
  pageNumbers: number[];
  excerpts: DocumentExcerpt[];
  /** "Explicit" or "Interpretative". */
  basis: string;
  significance: string | null;
  potentiallySignificant: boolean;
}

export interface ComparisonResult {
  overallSummary: string;
  comparedReliably: boolean;
  reliabilityNote: string | null;
  similarities: ComparisonPoint[];
  differences: DocumentDifference[];
  potentiallySignificantChanges: string[];
  uncertainties: string[];
  documentNames: string[];
  outputLanguage: string;
  disclaimer: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  /** Assistant only. */
  sufficientInformation?: boolean;
  evidence?: EvidenceReference[];
  uncertainties?: string[];
  /** Assistant error placeholder; excluded from history. */
  failed?: boolean;
}
