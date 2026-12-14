import { ReactNode } from "react";

export function Card({
  children,
  className = "",
  title,
  subtitle,
  action,
}: {
  children: ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <section
      className={`w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] shadow-sm ${className}`}
    >
      {(title || action) && (
        <header className="flex items-start justify-between gap-3 rounded-t-xl border-b border-[var(--color-border)] border-l-4 border-l-[var(--color-primary)] bg-slate-50/60 px-4 py-2.5 sm:px-5">
          <section className="min-w-0">
            {title && (
              <h2 className="text-sm font-semibold text-slate-900 sm:text-base">{title}</h2>
            )}
            {subtitle && (
              <p className="mt-0.5 text-sm text-[var(--color-muted)]">{subtitle}</p>
            )}
          </section>
          {action}
        </header>
      )}
      <section className="w-full p-4 sm:p-5">{children}</section>
    </section>
  );
}
