"use client";

import { Button } from "@/components/ui/Button";
import { downloadBlob, fullReportText } from "@/lib/report";
import type { AnalysisResult } from "@/types/analysis";
import { ChevronDown, Download, FileJson, FileText, Printer } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function DownloadMenu({ result, response }: { result: AnalysisResult; response: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const item = "flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm hover:bg-slate-100";

  return (
    <div ref={ref} className="relative">
      <Button variant="secondary" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <Download className="h-4 w-4" aria-hidden="true" />
        Download
        <ChevronDown className="h-4 w-4" aria-hidden="true" />
      </Button>
      {open && (
        <div role="menu" className="absolute right-0 z-10 mt-2 w-60 rounded-xl border border-border bg-white p-1 shadow-lg">
          <button role="menuitem" className={item} onClick={() => { setOpen(false); window.print(); }}>
            <Printer className="h-4 w-4" aria-hidden="true" />Print or save as PDF
          </button>
          <button
            role="menuitem"
            className={item}
            onClick={() => {
              setOpen(false);
              downloadBlob("letterlens-analysis.json", JSON.stringify({ ...result, suggestedResponse: response || null }, null, 2), "application/json");
            }}
          >
            <FileJson className="h-4 w-4" aria-hidden="true" />Download as JSON
          </button>
          <button
            role="menuitem"
            className={item}
            onClick={() => {
              setOpen(false);
              downloadBlob("letterlens-analysis.txt", fullReportText(result, response), "text/plain");
            }}
          >
            <FileText className="h-4 w-4" aria-hidden="true" />Download as text
          </button>
        </div>
      )}
    </div>
  );
}
