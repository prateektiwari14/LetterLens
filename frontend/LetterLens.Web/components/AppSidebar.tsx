"use client";

import { cn } from "@/lib/utils";
import { FileText, FolderOpen, HelpCircle, Info, Lock, Plus } from "lucide-react";
import Link from "next/link";

const links = [
  { href: "/", label: "My workspace", icon: FolderOpen },
  { href: "/help#how-it-works", label: "How it works", icon: HelpCircle },
  { href: "/help#supported-documents", label: "Supported documents", icon: FileText },
  { href: "/help#privacy", label: "Privacy and security", icon: Lock },
  { href: "/help#about", label: "About LetterLens", icon: Info },
];

export function AppSidebar({
  open,
  onNavigate,
  onNewAnalysis,
}: {
  open: boolean;
  onNavigate: () => void;
  onNewAnalysis: () => void;
}) {
  return (
    <>
      {open && <div className="fixed inset-0 top-16 z-20 bg-slate-900/30 lg:hidden" onClick={onNavigate} aria-hidden="true" />}
      <aside
        id="app-sidebar"
        className={cn(
          "print:hidden fixed inset-y-0 left-0 top-16 z-20 w-64 shrink-0 overflow-y-auto border-r border-border bg-white p-4 transition-transform lg:sticky lg:top-16 lg:z-0 lg:h-[calc(100vh-4rem)] lg:translate-x-0 lg:bg-transparent",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <nav aria-label="Sidebar" className="flex flex-col gap-1">
          <button
            type="button"
            onClick={onNewAnalysis}
            className="mb-2 flex items-center gap-3 rounded-lg bg-indigo-50 px-3 py-2.5 text-sm font-medium text-primary hover:bg-indigo-100"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New analysis
          </button>
          {links.map(({ href, label, icon: Icon }) => (
            <Link
              key={label}
              href={href}
              onClick={onNavigate}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-100"
            >
              <Icon className="h-4 w-4 text-muted" aria-hidden="true" />
              {label}
            </Link>
          ))}
        </nav>
        <p className="mt-6 px-3 text-xs leading-relaxed text-muted">
          Analyses are not saved. Results exist only in this browser tab until you close or reset it.
        </p>
      </aside>
    </>
  );
}
