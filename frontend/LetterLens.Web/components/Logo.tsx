import { cn } from "@/lib/utils";

export function Logo({ className, showName = true }: { className?: string; showName?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg width="32" height="32" viewBox="0 0 32 32" role="img" aria-label="LetterLens logo" className="shrink-0">
        <rect width="32" height="32" rx="9" fill="#1e2a78" />
        <path d="M9 9.5h8.5M9 14h6M9 18.5h4" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.9" />
        <circle cx="20" cy="19.5" r="5" fill="none" stroke="#5eead4" strokeWidth="2.2" />
        <path d="M23.7 23.2 26.5 26" stroke="#5eead4" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      {showName && (
        <span className="text-lg font-semibold tracking-tight text-foreground">
          Letter<span className="text-accent">Lens</span>
        </span>
      )}
    </span>
  );
}
