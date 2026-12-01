"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function useCopy(resetMs = 2000) {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const copy = useCallback(
    async (key: string, value: string) => {
      try {
        await navigator.clipboard.writeText(value);
        setCopied(key);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(null), resetMs);
        return true;
      } catch {
        setCopied(null);
        return false;
      }
    },
    [resetMs],
  );

  return { copied, copy };
}
