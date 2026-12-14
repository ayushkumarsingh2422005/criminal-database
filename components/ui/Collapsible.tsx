import { ReactNode } from "react";

/**
 * Compact expandable group (native <details>, so it works without client state).
 * Opens by default when `count` > 0 so active filters are never hidden.
 */
export function Collapsible({
  title,
  hint,
  count = 0,
  defaultOpen = false,
  children,
  className = "",
}: {
  title: string;
  hint?: string;
  /** Number of active items inside; shown as a badge. */
  count?: number;
  defaultOpen?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <details
      open={defaultOpen || count > 0 ? true : undefined}
      className={`group rounded-lg border border-[var(--color-border)] bg-white ${className}`}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-semibold text-slate-800 select-none hover:bg-slate-50 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate">{title}</span>
          {hint ? (
            <span className="hidden truncate text-xs font-normal text-[var(--color-muted)] sm:inline">
              {hint}
            </span>
          ) : null}
          {count > 0 ? (
            <span className="rounded-full bg-[var(--color-primary)] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
              {count}
            </span>
          ) : null}
        </span>
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </summary>
      <div className="border-t border-[var(--color-border)] p-3">{children}</div>
    </details>
  );
}
