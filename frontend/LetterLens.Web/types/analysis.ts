// Mirrors LetterLens.Api Models/Responses (JSON is camelCase).

export type Level = "high" | "medium" | "low";

export interface ImportantDate {
  description: string;
  date: string | null;
  originalDateText: string | null;
  evidence: string | null;
  pageNumber: number | null;
  confidence: Level;
}

export interface ActionItem {
  description: string;
  deadline: string | null;
  evidence: string | null;
  pageNumber: number | null;
  priority: Level;
}

export interface Consequence {
  description: string;
  evidence: string | null;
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
}

export type InputMode = "file" | "text";

export interface AnalysisInput {
  mode: InputMode;
  file: File | null;
  text: string;
  language: LanguageCode;
}

export type LanguageCode = "en" | "nl" | "de" | "fr" | "es" | "hi";
