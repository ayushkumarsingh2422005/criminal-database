"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import type { DashboardBlockId, DashboardDataMap } from "@/lib/dashboard-types";
import { Alert } from "@/components/ui/feedback";

export const PALETTE = [
  "#0f2e5a",
  "#0ea5e9",
  "#16a34a",
  "#f59e0b",
  "#dc2626",
  "#7c3aed",
  "#0d9488",
  "#db2777",
  "#64748b",
];

export const STATUS_COLORS: Record<string, string> = {
  wanted: "#dc2626",
  absconder: "#f59e0b",
  jail: "#475569",
  on_bail: "#16a34a",
};

export const VERIFICATION_COLORS = {
  overdue: "#dc2626",
  due_soon: "#f59e0b",
  current: "#16a34a",
  never: "#94a3b8",
} as const;

export type Option = { value: string; label: string };

export const RECORD_TYPE_OPTIONS: Option[] = [
  { value: "all", label: "All people" },
  { value: "criminal", label: "Criminal" },
  { value: "dagi", label: "Dagi" },
];

export const STATUS_OPTIONS: Option[] = [
  { value: "all", label: "All statuses" },
  { value: "wanted", label: "Wanted" },
  { value: "absconder", label: "Absconder" },
  { value: "jail", label: "Jail" },
  { value: "on_bail", label: "On bail" },
];

export const TOP_N_OPTIONS: Option[] = [
  { value: "5", label: "Top 5" },
  { value: "10", label: "Top 10" },
  { value: "20", label: "Top 20" },
  { value: "100", label: "All" },
];

/** Link to the search page with the matching filters applied. */
export function searchHref(filters: Record<string, string | undefined>) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value && value !== "all") query.set(key, value);
  }
  const text = query.toString();
  return text ? `/search?${text}` : "/search";
}

/** Loads one dashboard block; reloads whenever its filters change. */
export function useDashboardBlock<K extends DashboardBlockId>(
  block: K,
  filters: Record<string, string>
) {
  const query = new URLSearchParams(
    Object.entries(filters)
      .filter(([, value]) => value && value !== "all")
      .sort(([a], [b]) => a.localeCompare(b))
  ).toString();

  const [state, setState] = useState<{
    key: string;
    data: DashboardDataMap[K] | null;
    error: string;
  }>({ key: "", data: null, error: "" });

  useEffect(() => {
    let active = true;
    fetch(`/api/dashboard/${block}${query ? `?${query}` : ""}`)
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.error ?? "Could not load this block");
        if (active) setState({ key: query, data: body as DashboardDataMap[K], error: "" });
      })
      .catch((err: unknown) => {
        if (active) {
          setState({
            key: query,
            data: null,
            error: err instanceof Error ? err.message : "Could not load this block",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [block, query]);

  return {
    data: state.data,
    error: state.key === query ? state.error : "",
    loading: state.key !== query,
  };
}

export function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Option[];
}) {
  return (
    <label className="flex min-w-[7rem] flex-1 flex-col gap-0.5 text-[10px] font-bold uppercase tracking-wide text-slate-500">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium normal-case tracking-normal text-slate-800 focus:border-sky-500 focus:outline-none"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function BlockCard({
  title,
  subtitle,
  filters,
  loading,
  error,
  empty,
  href,
  hrefLabel,
  className = "",
  children,
}: {
  title: string;
  subtitle?: string;
  filters?: ReactNode;
  loading: boolean;
  error: string;
  empty?: boolean;
  href?: string;
  hrefLabel?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={`flex flex-col rounded-xl border border-slate-200 bg-white p-3 shadow-sm ${className}`}
    >
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#0f2e5a] sm:text-sm">
            {title}
          </h2>
          {subtitle ? <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p> : null}
        </div>
        {href ? (
          <Link
            href={href}
            className="text-[11px] font-bold uppercase tracking-wide text-sky-700 hover:underline"
          >
            {hrefLabel ?? "Open"} →
          </Link>
        ) : null}
      </header>
      {filters ? <div className="mt-2 flex flex-wrap gap-2">{filters}</div> : null}
      <div className="relative mt-2 min-h-[200px] flex-1">
        {error ? (
          <Alert tone="error">{error}</Alert>
        ) : empty && !loading ? (
          <p className="flex h-full min-h-[200px] items-center justify-center text-sm text-slate-500">
            No data for these filters.
          </p>
        ) : (
          children
        )}
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-white/70 text-xs font-semibold text-slate-500">
            Loading…
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function Legend({
  items,
}: {
  items: { label: string; color: string; value: number | string }[];
}) {
  return (
    <ul className="grid gap-1 text-xs text-slate-700">
      {items.map((item) => (
        <li key={item.label} className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: item.color }}
            />
            {item.label}
          </span>
          <span className="font-bold text-slate-900">{item.value}</span>
        </li>
      ))}
    </ul>
  );
}

export function StatTile({
  label,
  value,
  href,
  tone = "slate",
}: {
  label: string;
  value: number;
  href?: string;
  tone?: "slate" | "blue" | "amber";
}) {
  const tones = {
    slate: "border-slate-200 bg-slate-50",
    blue: "border-blue-100 bg-[#f8faff]",
    amber: "border-amber-100 bg-[#fffdf5]",
  } as const;
  const body = (
    <div className={`rounded-lg border p-2 text-center ${tones[tone]}`}>
      <p className="text-xl font-black text-slate-900">{value.toLocaleString("en-IN")}</p>
      <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">
        {label}
      </p>
    </div>
  );
  return href ? (
    <Link href={href} className="block transition hover:opacity-80">
      {body}
    </Link>
  ) : (
    body
  );
}
