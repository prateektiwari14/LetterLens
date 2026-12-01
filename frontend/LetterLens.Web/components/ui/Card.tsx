import { cn } from "@/lib/utils";
import type { HTMLAttributes, ReactNode } from "react";

export function Card({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={cn("print-card rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6", className)}
      {...props}
    />
  );
}

export function CardHeader({
  icon,
  title,
  description,
  action,
  id,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  id?: string;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        {icon && (
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-primary" aria-hidden="true">
            {icon}
          </span>
        )}
        <div>
          <h2 id={id} className="text-lg font-semibold tracking-tight">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted">{description}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}
