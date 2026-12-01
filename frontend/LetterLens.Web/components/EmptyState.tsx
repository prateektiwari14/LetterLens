import type { ReactNode } from "react";

export function EmptyState({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed border-border bg-slate-50/60 px-6 py-8 text-center">
      <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-indigo-50 text-primary" aria-hidden="true">{icon}</span>
      <p className="font-medium">{title}</p>
      {children && <div className="mt-1 text-sm text-muted">{children}</div>}
    </div>
  );
}
