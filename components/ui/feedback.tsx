import { ReactNode } from "react";

type AlertTone = "error" | "warning" | "info" | "success";

const alertStyles: Record<AlertTone, string> = {
  error: "border-red-200 bg-red-50 text-red-800",
  warning: "border-amber-200 bg-amber-50 text-amber-950",
  info: "border-sky-200 bg-sky-50 text-sky-900",
  success: "border-green-200 bg-green-50 text-green-800",
};

/** Inline message banner. Use instead of ad-hoc red/amber paragraphs. */
export function Alert({
  tone = "info",
  children,
  className = "",
}: {
  tone?: AlertTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-lg border px-3 py-2 text-sm ${alertStyles[tone]} ${className}`}
    >
      {children}
    </p>
  );
}

export function Spinner({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      className={`animate-spin text-[var(--color-primary)] ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.2" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Standard loading placeholder. */
export function LoadingState({
  label = "Loading…",
  className = "py-10",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      className={`flex items-center justify-center gap-2 text-sm text-[var(--color-muted)] ${className}`}
    >
      <Spinner />
      <span>{label}</span>
    </div>
  );
}

/** Standard empty-list placeholder. */
export function EmptyState({
  title,
  hint,
  action,
  className = "py-10",
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col items-center gap-1 text-center ${className}`}>
      <svg
        viewBox="0 0 24 24"
        className="mb-1 h-8 w-8 text-slate-300"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        aria-hidden
      >
        <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
      </svg>
      <p className="text-sm font-medium text-slate-700">{title}</p>
      {hint ? <p className="max-w-md text-xs text-[var(--color-muted)]">{hint}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}
