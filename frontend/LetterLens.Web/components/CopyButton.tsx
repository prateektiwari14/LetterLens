"use client";

import { Button } from "@/components/ui/Button";
import { useCopy } from "@/hooks/useCopy";
import { Check, Copy } from "lucide-react";

export function CopyButton({ id, text, label, variant = "secondary" }: { id: string; text: string; label: string; variant?: "secondary" | "ghost" }) {
  const { copied, copy } = useCopy();
  const done = copied === id;
  return (
    <Button size="sm" variant={variant} onClick={() => copy(id, text)} className="print:hidden">
      {done ? <Check className="h-4 w-4 text-success" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
      <span aria-live="polite">{done ? "Copied" : label}</span>
    </Button>
  );
}
