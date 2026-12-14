"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  DataTable,
  DataTableBody,
  DataTableCell,
  DataTableHead,
  DataTableHeaderCell,
  DataTableRow,
} from "@/components/ui/DataTable";
import { useAppSession } from "@/components/session/SessionProvider";
import { formatDateTimeDisplay } from "@/lib/date-utils";
import { VERIFICATION_STATUS_LABELS } from "@/lib/verification-shared";
import type { VerificationStatus } from "@/lib/verification-shared";
import { Alert, EmptyState, LoadingState } from "@/components/ui/feedback";
import { verificationIntervalLabel } from "@/lib/verification-intervals";
import type {
  IntervalSummary,
  VerificationDashboard,
  VerificationDashboardRow,
  VerificationStatusCounts,
} from "@/lib/verification-dashboard-types";

const STATUS_ORDER: VerificationStatus[] = [
  "overdue",
  "due_soon",
  "current",
  "never",
];

const STATUS_TONE: Record<
  VerificationStatus,
  { tile: string; active: string; count: string }
> = {
  overdue: {
    tile: "border-red-200 bg-red-50 hover:bg-red-100",
    active: "border-red-600 ring-2 ring-red-600",
    count: "text-red-800",
  },
  due_soon: {
    tile: "border-amber-200 bg-amber-50 hover:bg-amber-100",
    active: "border-amber-600 ring-2 ring-amber-600",
    count: "text-amber-900",
  },
  current: {
    tile: "border-green-200 bg-green-50 hover:bg-green-100",
    active: "border-green-700 ring-2 ring-green-700",
    count: "text-green-800",
  },
  never: {
    tile: "border-slate-200 bg-slate-50 hover:bg-slate-100",
    active: "border-slate-700 ring-2 ring-slate-700",
    count: "text-slate-800",
  },
};

type Selection = {
  status: VerificationStatus | null;
  intervalDays: number | null;
};

const NO_SELECTION: Selection = { status: null, intervalDays: null };

export default function VerificationDashboardPage() {
  const session = useAppSession();
  const [data, setData] = useState<VerificationDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selection, setSelection] = useState<Selection>(NO_SELECTION);
  const [page, setPage] = useState(1);

  const load = useCallback(async (nextPage: number, selected: Selection) => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ page: String(nextPage), limit: "15" });
    if (selected.status) params.set("status", selected.status);
    if (selected.intervalDays) params.set("interval", String(selected.intervalDays));
    try {
      const res = await fetch(`/api/verification/dashboard?${params}`);
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Failed to load dashboard");
      setData(body);
      setPage(body.page ?? nextPage);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // The home dashboard links here with ?status=overdue (etc.) pre-selected.
    const fromUrl = new URLSearchParams(window.location.search).get("status");
    const initial: Selection = STATUS_ORDER.includes(fromUrl as VerificationStatus)
      ? { status: fromUrl as VerificationStatus, intervalDays: null }
      : NO_SELECTION;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelection(initial);
    void load(1, initial);
  }, [load]);

  function apply(next: Selection) {
    setSelection(next);
    void load(1, next);
  }

  /** Clicking the same status tile again clears it; the interval filter stays. */
  function chooseStatus(status: VerificationStatus) {
    apply({
      ...selection,
      status: selection.status === status ? null : status,
    });
  }

  function chooseInterval(intervalDays: number, status: VerificationStatus | null) {
    const same = selection.intervalDays === intervalDays && selection.status === status;
    apply(same ? NO_SELECTION : { intervalDays, status });
  }

  const hasSelection = !!(selection.status || selection.intervalDays);
  const scopeLabel =
    session.role === "superadmin"
      ? "All police stations"
      : session.policeStationName
        ? session.policeStationName
        : "Your thana";

  const listTitle = [
    selection.status ? VERIFICATION_STATUS_LABELS[selection.status].en : "Everyone",
    selection.intervalDays ? `every ${selection.intervalDays} days` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <section className="w-full space-y-4">
      <PageHeader
        title="Verification Dashboard"
        subtitle={`${scopeLabel} — each person is checked against their own interval, or the default when none is set. Due soon means the next check is within 7 days.`}
      />

      {error ? <Alert tone="error">{error}</Alert> : null}

      <Card
        title="Verification"
        subtitle={
          data
            ? `${data.criminal.total} people · ${data.criminalPeriodLabel}`
            : "Loading…"
        }
      >
        <StatusGrid
          counts={data?.criminal}
          loading={loading && !data}
          activeStatus={selection.status}
          onSelect={chooseStatus}
        />
      </Card>

      <Card
        title="By verification interval"
        subtitle={
          data
            ? `${data.ownInterval} ${data.ownInterval === 1 ? "person has" : "people have"} their own interval · ${data.usingDefault} follow the default (${data.criminalFrequencyDays} days). Click an interval or a number to list people.`
            : "Loading…"
        }
      >
        <IntervalTable
          intervals={data?.intervals ?? []}
          loading={loading && !data}
          selection={selection}
          onSelect={chooseInterval}
        />
      </Card>

      <Card
        title={hasSelection ? listTitle : "Records"}
        subtitle={
          hasSelection
            ? `${data?.total ?? 0} matching records, longest unverified first`
            : "Choose a status or an interval above to list the people in that group."
        }
        action={
          hasSelection ? (
            <Button type="button" variant="outline" size="sm" onClick={() => apply(NO_SELECTION)}>
              Clear
            </Button>
          ) : null
        }
      >
        {!hasSelection ? (
          <p className="text-sm text-[var(--color-muted)]">
            Combine them to narrow down, for example overdue people on a 30-day interval.
          </p>
        ) : loading ? (
          <LoadingState label="Loading records…" />
        ) : (
          <RecordTable
            items={data?.items ?? []}
            page={page}
            totalPages={data?.totalPages ?? 0}
            onPage={(next) => load(next, selection)}
          />
        )}
      </Card>
    </section>
  );
}

function CountCell({
  count,
  tone,
  active,
  onClick,
}: {
  count: number;
  tone: string;
  active: boolean;
  onClick: () => void;
}) {
  if (count === 0) {
    return <span className="px-2 text-slate-300">0</span>;
  }
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-w-8 rounded-md px-2 py-0.5 text-sm font-semibold hover:bg-slate-100 ${tone} ${
        active ? "bg-slate-100 ring-1 ring-slate-400" : ""
      }`}
    >
      {count}
    </button>
  );
}

function IntervalTable({
  intervals,
  loading,
  selection,
  onSelect,
}: {
  intervals: IntervalSummary[];
  loading: boolean;
  selection: Selection;
  onSelect: (days: number, status: VerificationStatus | null) => void;
}) {
  if (loading) return <LoadingState label="Loading intervals…" />;
  if (intervals.length === 0) return <EmptyState title="No people to show" />;

  return (
    <DataTable>
      <DataTableHead>
        <DataTableHeaderCell>Interval</DataTableHeaderCell>
        <DataTableHeaderCell>People</DataTableHeaderCell>
        <DataTableHeaderCell>Picked on record</DataTableHeaderCell>
        {STATUS_ORDER.map((status) => (
          <DataTableHeaderCell key={status}>
            {VERIFICATION_STATUS_LABELS[status].en}
          </DataTableHeaderCell>
        ))}
        <DataTableHeaderCell>Overdue share</DataTableHeaderCell>
      </DataTableHead>
      <DataTableBody>
        {intervals.map((row) => {
          const overdueShare =
            row.counts.total > 0 ? Math.round((row.counts.overdue / row.counts.total) * 100) : 0;
          return (
            <DataTableRow key={row.days}>
              <DataTableCell>
                <button
                  type="button"
                  onClick={() => onSelect(row.days, null)}
                  className={`font-medium text-[var(--color-primary)] hover:underline ${
                    selection.intervalDays === row.days && !selection.status ? "underline" : ""
                  }`}
                >
                  {verificationIntervalLabel(row.days)}
                </button>
                {row.isDefault ? (
                  <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                    Default
                  </span>
                ) : null}
              </DataTableCell>
              <DataTableCell>
                <span className="font-semibold">{row.counts.total}</span>
              </DataTableCell>
              <DataTableCell>
                <span className="text-sm text-[var(--color-muted)]">
                  {row.chosen} of {row.counts.total}
                </span>
              </DataTableCell>
              {STATUS_ORDER.map((status) => (
                <DataTableCell key={status}>
                  <CountCell
                    count={row.counts[status]}
                    tone={STATUS_TONE[status].count}
                    active={selection.intervalDays === row.days && selection.status === status}
                    onClick={() => onSelect(row.days, status)}
                  />
                </DataTableCell>
              ))}
              <DataTableCell>
                <section className="flex items-center gap-2">
                  <span className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-200">
                    <span
                      className="block h-full bg-red-500"
                      style={{ width: `${overdueShare}%` }}
                    />
                  </span>
                  <span className="text-xs text-[var(--color-muted)]">{overdueShare}%</span>
                </section>
              </DataTableCell>
            </DataTableRow>
          );
        })}
      </DataTableBody>
    </DataTable>
  );
}

/** "Overdue by 12 days" / "Due in 3 days" next to the due date. */
function dueHint(row: VerificationDashboardRow): string | null {
  if (!row.nextVerificationDue) return null;
  const days = Math.round(
    (new Date(row.nextVerificationDue).getTime() - Date.now()) / (24 * 60 * 60 * 1000)
  );
  if (Number.isNaN(days)) return null;
  if (days < 0) return `Overdue by ${-days} day${days === -1 ? "" : "s"}`;
  if (days === 0) return "Due today";
  return `Due in ${days} day${days === 1 ? "" : "s"}`;
}
function StatusGrid({
  counts,
  loading,
  activeStatus,
  onSelect,
}: {
  counts?: VerificationStatusCounts;
  loading: boolean;
  activeStatus: VerificationStatus | null;
  onSelect: (status: VerificationStatus) => void;
}) {
  return (
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {STATUS_ORDER.map((status) => (
        <StatusButton
          key={status}
          status={status}
          count={loading ? "—" : counts?.[status] ?? 0}
          active={activeStatus === status}
          onClick={() => onSelect(status)}
        />
      ))}
    </section>
  );
}

function StatusButton({
  status,
  count,
  active,
  onClick,
}: {
  status: VerificationStatus;
  count: number | string;
  active: boolean;
  onClick: () => void;
}) {
  const labels = VERIFICATION_STATUS_LABELS[status];
  const tone = STATUS_TONE[status];
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-xl border px-4 py-3 text-left transition ${tone.tile} ${active ? tone.active : ""}`}
    >
      <p className={`text-2xl font-bold ${tone.count}`}>{count}</p>
      <p className="mt-1 text-sm font-medium text-slate-900">{labels.en}</p>
      <p className="text-xs text-slate-600">{labels.hi}</p>
    </button>
  );
}

function RecordTable({
  items,
  page,
  totalPages,
  onPage,
}: {
  items: VerificationDashboardRow[];
  page: number;
  totalPages: number;
  onPage: (page: number) => void;
}) {
  if (items.length === 0) {
    return <EmptyState title="No records in this group" />;
  }

  return (
    <section className="space-y-4">
      <DataTable>
        <DataTableHead>
          <DataTableHeaderCell>Person</DataTableHeaderCell>
          <DataTableHeaderCell>Thana</DataTableHeaderCell>
          <DataTableHeaderCell>Period</DataTableHeaderCell>
          <DataTableHeaderCell>Status</DataTableHeaderCell>
          <DataTableHeaderCell>Last verified</DataTableHeaderCell>
          <DataTableHeaderCell>Next due</DataTableHeaderCell>
        </DataTableHead>
        <DataTableBody>
          {items.map((row) => (
            <DataTableRow key={row.id}>
              <DataTableCell>
                <Link
                  href={`/criminals/${row.id}`}
                  className="font-medium text-[var(--color-primary)] hover:underline"
                >
                  {row.name}
                </Link>
                <p className="text-xs text-[var(--color-muted)]">
                  PID {row.pid}
                  {row.dagiNumber ? ` · Dagi ${row.dagiNumber}` : ""}
                </p>
              </DataTableCell>
              <DataTableCell>{row.thana ?? "—"}</DataTableCell>
              <DataTableCell>{verificationIntervalLabel(row.frequencyDays)}</DataTableCell>
              <DataTableCell>
                <Badge variant={VERIFICATION_STATUS_LABELS[row.status].variant}>
                  {VERIFICATION_STATUS_LABELS[row.status].en}
                </Badge>
              </DataTableCell>
              <DataTableCell>
                {row.lastVerifiedAt ? formatDateTimeDisplay(row.lastVerifiedAt) : "—"}
              </DataTableCell>
              <DataTableCell>
                {row.nextVerificationDue ? formatDateTimeDisplay(row.nextVerificationDue) : "—"}
                {dueHint(row) ? (
                  <p
                    className={`text-xs ${
                      row.status === "overdue" ? "font-medium text-red-700" : "text-[var(--color-muted)]"
                    }`}
                  >
                    {dueHint(row)}
                  </p>
                ) : null}
              </DataTableCell>
            </DataTableRow>
          ))}
        </DataTableBody>
      </DataTable>
      {totalPages > 1 ? (
        <footer className="flex items-center justify-between gap-3">
          <p className="text-sm text-[var(--color-muted)]">
            Page {page} of {totalPages}
          </p>
          <section className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => onPage(page - 1)}
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => onPage(page + 1)}
            >
              Next
            </Button>
          </section>
        </footer>
      ) : null}
    </section>
  );
}
