"use client";

import { LANGUAGES } from "@/lib/configuration";
import type { LanguageCode } from "@/types/analysis";
import { Languages } from "lucide-react";
import { useId } from "react";

export function LanguageSelector({
  value,
  onChange,
  disabled,
  label = "Explain it in",
}: {
  value: LanguageCode;
  onChange: (l: LanguageCode) => void;
  disabled?: boolean;
  label?: string;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 flex items-center gap-2 text-sm font-medium">
        <Languages className="h-4 w-4 text-muted" aria-hidden="true" />
        {label}
      </label>
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as LanguageCode)}
        className="h-11 w-full rounded-lg border border-border bg-white px-3 text-sm sm:w-64"
      >
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.name} ({l.native})
          </option>
        ))}
      </select>
    </div>
  );
}
