"use client";

import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/Button";
import { Menu, Plus, X } from "lucide-react";
import Link from "next/link";

export function AppHeader({
  menuOpen,
  onToggleMenu,
  onNewAnalysis,
}: {
  menuOpen: boolean;
  onToggleMenu: () => void;
  onNewAnalysis: () => void;
}) {
  return (
    <header className="print:hidden sticky top-0 z-30 border-b border-border bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleMenu}
            aria-expanded={menuOpen}
            aria-controls="app-sidebar"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className="flex h-10 w-10 items-center justify-center rounded-lg hover:bg-slate-100 lg:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
          <Link href="/" aria-label="LetterLens home"><Logo /></Link>
        </div>
        <nav aria-label="Primary" className="hidden items-center gap-1 text-sm md:flex">
          <Link href="/" className="rounded-lg px-3 py-2 hover:bg-slate-100">Understand</Link>
          <Link href="/ask" className="rounded-lg px-3 py-2 hover:bg-slate-100">Ask</Link>
          <Link href="/compare" className="rounded-lg px-3 py-2 hover:bg-slate-100">Compare</Link>
          <Link href="/help#how-it-works" className="rounded-lg px-3 py-2 hover:bg-slate-100">Help</Link>
          <Link href="/help#privacy" className="rounded-lg px-3 py-2 hover:bg-slate-100">Privacy</Link>
        </nav>
        <Button onClick={onNewAnalysis} size="sm">
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">New analysis</span>
          <span className="sm:hidden">New</span>
        </Button>
      </div>
    </header>
  );
}
