"use client";

import { AppHeader } from "@/components/AppHeader";
import { AppSidebar } from "@/components/AppSidebar";
import { ConfirmationDialog } from "@/components/ConfirmationDialog";
import { useAnalysis } from "@/hooks/useAnalysis";
import { useChat } from "@/hooks/useChat";
import { useCompare } from "@/hooks/useCompare";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

export function AppShell({ children }: { children: ReactNode }) {
  const { hasInput, result, status, reset } = useAnalysis();
  const { clear: clearChat } = useChat();
  const { docs, clear: clearCompare } = useCompare();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const startNew = () => {
    setMenuOpen(false);
    if (hasInput || result || docs.length > 0 || status === "loading") setConfirmOpen(true);
    else router.push("/");
  };

  const confirmNew = () => {
    setConfirmOpen(false);
    reset();
    clearChat();
    clearCompare();
    router.push("/");
  };

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:shadow"
      >
        Skip to content
      </a>
      <AppHeader menuOpen={menuOpen} onToggleMenu={() => setMenuOpen((o) => !o)} onNewAnalysis={startNew} />
      <div className="mx-auto flex w-full max-w-7xl flex-1">
        <AppSidebar open={menuOpen} onNavigate={() => setMenuOpen(false)} onNewAnalysis={startNew} />
        <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
      <ConfirmationDialog
        open={confirmOpen}
        title="Start a new analysis?"
        confirmLabel="Discard and start new"
        onConfirm={confirmNew}
        onCancel={() => setConfirmOpen(false)}
      >
        Your current documents, analysis and conversation are kept only in this browser tab and will be discarded. They cannot be recovered.
      </ConfirmationDialog>
    </div>
  );
}
