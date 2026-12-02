"use client";

import { CompareResults } from "@/components/CompareResults";
import { CompareWorkspace } from "@/components/CompareWorkspace";
import { useCompare } from "@/hooks/useCompare";

export default function ComparePage() {
  const { status, result } = useCompare();
  return status === "done" && result ? <CompareResults /> : <CompareWorkspace />;
}
