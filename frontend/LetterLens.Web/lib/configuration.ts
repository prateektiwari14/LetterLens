import type { LanguageCode } from "@/types/analysis";

// Empty string = same-origin requests, forwarded to the .NET API by the Next.js rewrite.
export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/+$/, "");

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_TEXT_CHARACTERS = 90_000;

export interface SupportedFileType {
  label: string;
  extensions: string[];
  mimeTypes: string[];
  isImage: boolean;
}

export const SUPPORTED_FILE_TYPES: SupportedFileType[] = [
  { label: "PDF", extensions: [".pdf"], mimeTypes: ["application/pdf"], isImage: false },
  { label: "JPG", extensions: [".jpg", ".jpeg"], mimeTypes: ["image/jpeg", "image/jpg"], isImage: true },
  { label: "PNG", extensions: [".png"], mimeTypes: ["image/png"], isImage: true },
  { label: "TIFF", extensions: [".tif", ".tiff"], mimeTypes: ["image/tiff", "image/tif"], isImage: true },
];

export const FILE_ACCEPT = SUPPORTED_FILE_TYPES.flatMap((t) => [...t.extensions, ...t.mimeTypes]).join(",");
export const SUPPORTED_FORMATS_LABEL = "PDF, JPG, JPEG, PNG or TIFF";

export const LANGUAGES: { code: LanguageCode; name: string; native: string }[] = [
  { code: "en", name: "English", native: "English" },
  { code: "nl", name: "Dutch", native: "Nederlands" },
  { code: "de", name: "German", native: "Deutsch" },
  { code: "fr", name: "French", native: "Français" },
  { code: "es", name: "Spanish", native: "Español" },
  { code: "hi", name: "Hindi", native: "हिन्दी" },
];

export function languageName(code: LanguageCode): string {
  return LANGUAGES.find((l) => l.code === code)?.name ?? code;
}
