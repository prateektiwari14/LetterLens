import { Button } from "@/components/ui/Button";
import { Loader2, Sparkles } from "lucide-react";

export function AnalyzeButton({
  disabled,
  loading,
  onClick,
  label = "Explain my document",
}: {
  disabled?: boolean;
  loading?: boolean;
  onClick: () => void;
  label?: string;
}) {
  return (
    <Button size="lg" className="w-full sm:w-auto" disabled={disabled || loading} onClick={onClick} aria-busy={loading}>
      {loading ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <Sparkles className="h-5 w-5" aria-hidden="true" />}
      {loading ? "Analyzing…" : label}
    </Button>
  );
}
