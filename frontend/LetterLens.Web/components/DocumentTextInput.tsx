"use client";

import { Button } from "@/components/ui/Button";
import { MAX_TEXT_CHARACTERS } from "@/lib/configuration";
import { cn } from "@/lib/utils";
import { ClipboardPaste, Eraser } from "lucide-react";
import { useId } from "react";

export function DocumentTextInput({
  value,
  onChange,
  disabled,
  error,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  error?: string | null;
}) {
  const id = useId();
  const over = value.length > MAX_TEXT_CHARACTERS;

  const paste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) onChange(value ? `${value}\n${clip}` : clip);
    } catch {
      // Clipboard permission denied: the user can still paste with the keyboard.
    }
  };

  return (
    <div>
      <label htmlFor={id} className="sr-only">Document text</label>
      <textarea
        id={id}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        rows={12}
        placeholder="Paste the text of your letter or document here…"
        aria-invalid={Boolean(error) || over}
        aria-describedby={`${id}-count`}
        className={cn(
          "w-full resize-y rounded-xl border bg-white p-4 text-sm leading-relaxed shadow-inner placeholder:text-slate-400",
          error || over ? "border-red-300" : "border-border",
        )}
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p id={`${id}-count`} className={cn("text-xs", over ? "font-medium text-danger" : "text-muted")}>
          {value.length.toLocaleString()} / {MAX_TEXT_CHARACTERS.toLocaleString()} characters
        </p>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" disabled={disabled} onClick={paste}>
            <ClipboardPaste className="h-4 w-4" aria-hidden="true" />
            Paste from clipboard
          </Button>
          <Button size="sm" variant="secondary" disabled={disabled || value.length === 0} onClick={() => onChange("")}>
            <Eraser className="h-4 w-4" aria-hidden="true" />
            Clear text
          </Button>
        </div>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
    </div>
  );
}
