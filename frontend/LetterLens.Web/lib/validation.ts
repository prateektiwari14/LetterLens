import { MAX_FILE_BYTES, MAX_TEXT_CHARACTERS, SUPPORTED_FILE_TYPES, SUPPORTED_FORMATS_LABEL, type SupportedFileType } from "@/lib/configuration";
import type { AnalysisInput } from "@/types/analysis";

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function detectFileType(file: File): SupportedFileType | null {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();
  return (
    SUPPORTED_FILE_TYPES.find(
      (t) => t.extensions.some((e) => name.endsWith(e)) && (type === "" || t.mimeTypes.includes(type)),
    ) ?? null
  );
}

export function validateFile(file: File): string | null {
  if (!detectFileType(file)) return `This file type isn't supported. Please choose a ${SUPPORTED_FORMATS_LABEL} file, or paste the text instead.`;
  if (file.size === 0) return "This file is empty. Please choose a different file.";
  if (file.size > MAX_FILE_BYTES) {
    return `This file is ${formatBytes(file.size)}. The maximum size is ${formatBytes(MAX_FILE_BYTES)}.`;
  }
  return null;
}

export function validateText(text: string): string | null {
  if (text.trim().length === 0) return "Please paste the text of your document.";
  if (text.length > MAX_TEXT_CHARACTERS) {
    return `The text is ${text.length.toLocaleString()} characters. The maximum is ${MAX_TEXT_CHARACTERS.toLocaleString()}.`;
  }
  return null;
}

export function validateInput(input: AnalysisInput): string | null {
  if (input.mode === "file") {
    if (!input.file) return "Choose a document to continue.";
    return validateFile(input.file);
  }
  return validateText(input.text);
}

/** Returns a display string only when the value is a valid ISO calendar date. */
export function parseIsoDate(value: string | null): Date | null {
  if (!value) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim());
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return null;
  return date;
}

export function formatIsoDate(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(date);
}
