import { ReactNode } from "react";

export function DataTable({
  children,
  className = "",
  flush = false,
}: {
  children: ReactNode;
  className?: string;
  /** Drop the outer border/rounding (table fills its container). */
  flush?: boolean;
}) {
  return (
    <section
      className={`w-full overflow-x-auto ${flush ? "" : "rounded-lg border border-[var(--color-border)]"} ${className}`}
    >
      <table className="w-full text-left text-sm">{children}</table>
    </section>
  );
}

export function DataTableHead({ children }: { children: ReactNode }) {
  return (
    <thead>
      <tr className="border-b border-[var(--color-border)] bg-[var(--color-primary-light)]">
        {children}
      </tr>
    </thead>
  );
}

export function DataTableHeaderCell({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <th
      className={`px-3 py-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-primary)] ${className}`}
    >
      {children}
    </th>
  );
}

export function DataTableBody({ children }: { children: ReactNode }) {
  return <tbody className="bg-white">{children}</tbody>;
}

export function DataTableRow({ children }: { children: ReactNode }) {
  return (
    <tr className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-slate-50/80">
      {children}
    </tr>
  );
}

export function DataTableCell({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return <td className={`px-3 py-2 align-middle ${className}`}>{children}</td>;
}
