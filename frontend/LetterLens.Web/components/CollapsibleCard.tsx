"use client";

import { CopyButton } from "@/components/CopyButton";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";

export function CollapsibleCard({
  id,
  title,
  description,
  icon,
  defaultOpen = true,
  copyText,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  icon?: ReactNode;
  defaultOpen?: boolean;
  copyText?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Card aria-labelledby={`${id}-h`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <button
          type="button"
          className="flex min-w-0 flex-1 items-start gap-3 text-left"
          aria-expanded={open}
          aria-controls={`${id}-body`}
          onClick={() => setOpen((o) => !o)}
        >
          {icon && (
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-primary" aria-hidden="true">
              {icon}
            </span>
          )}
          <span className="min-w-0 flex-1">
            <h2 id={`${id}-h`} className="text-lg font-semibold tracking-tight">{title}</h2>
            {description && <span className="mt-0.5 block text-sm text-muted">{description}</span>}
          </span>
          <ChevronDown className={cn("mt-2 h-4 w-4 shrink-0 text-muted transition-transform print:hidden", open && "rotate-180")} aria-hidden="true" />
        </button>
        {copyText && <CopyButton id={id} text={copyText} label="Copy" />}
      </div>
      <div id={`${id}-body`} className={open ? "mt-4" : "hidden print:mt-4 print:block"}>
        {children}
      </div>
    </Card>
  );
}
