import type { ActionItem, AnalysisResult } from "@/types/analysis";
import { formatIsoDate, parseIsoDate } from "@/lib/validation";

export function summaryText(r: AnalysisResult): string {
  return r.summary;
}

export function datesText(r: AnalysisResult): string {
  return r.importantDates
    .map((d) => {
      const parsed = parseIsoDate(d.date);
      const when = parsed && !d.needsVerification ? formatIsoDate(parsed) : `${d.originalDateText ?? "Date not specified"} (needs verification)`;
      return `- ${when}: ${d.description}${d.pageNumber ? ` (page ${d.pageNumber})` : ""}`;
    })
    .join("\n");
}

export function actionItemText(a: ActionItem): string {
  const due = parseIsoDate(a.dueDate);
  const deadline = due ? formatIsoDate(due) : a.deadline;
  const kind = a.actionType === "ExplicitRequirement" ? "required by the document" : "suggested by LetterLens";
  return [
    `${a.description}`,
    ...(a.reason ? [`Why it matters: ${a.reason}`] : []),
    `Type: ${kind}; priority: ${a.priority}${deadline ? `; deadline: ${deadline}` : ""}${a.pageNumber ? `; page ${a.pageNumber}` : ""}`,
  ].join("\n");
}

export function actionsText(r: AnalysisResult): string {
  return r.actionItems.map((a) => `- ${actionItemText(a).replace(/\n/g, "\n  ")}`).join("\n");
}

export function fullReportText(r: AnalysisResult, response?: string): string {
  const parts: string[] = [
    "LetterLens analysis",
    `Document type: ${r.documentType}`,
    ...(r.sender ? [`Sender: ${r.sender}`] : []),
    `Original language: ${r.originalLanguage}`,
    `Explanation language: ${r.outputLanguage}`,
    ...(r.extraction ? [`Text extraction: ${r.extraction.method}, ${r.extraction.pageCount} page(s)`, ...r.extraction.warnings.map((w) => `Warning: ${w}`)] : []),
    "",
    "SUMMARY",
    r.summary,
    "",
    "EXPLANATION",
    r.explanation,
  ];
  if (r.importantDates.length) parts.push("", "IMPORTANT DATES", datesText(r));
  if (r.actionItems.length) parts.push("", "ACTION ITEMS", actionsText(r));
  if (r.consequences.length) {
    parts.push("", "CONSEQUENCES", ...r.consequences.map((c) => `- ${c.kind === "PossibleImplication" ? "[Possible implication, not stated] " : ""}${c.description}`));
  }
  if (r.suggestedNextStep) parts.push("", "SUGGESTED NEXT STEP", r.suggestedNextStep);
  const draft = response ?? r.suggestedResponse;
  if (draft) parts.push("", "SUGGESTED RESPONSE (draft, not sent)", draft);
  if (r.uncertainties.length) parts.push("", "UNCERTAINTIES", ...r.uncertainties.map((u) => `- ${u}`));
  parts.push("", "DISCLAIMER", r.disclaimer);
  return parts.join("\n");
}

export function downloadBlob(filename: string, content: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
