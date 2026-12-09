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
import type {
  DagiPeriodSummary,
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
  track: "criminal" | "dagi";
  status: VerificationStatus;
  periodDays?: number;
};

export default function VerificationDashboardPage() {
  const session = useAppSession();
  const [data, setData] = useState<VerificationDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selection, setSelection] = useState<Selection | null>(null);
  const [page, setPage] = useState(1);

  const load = useCallback(async (nextPage: number, selected: Selection | null) => {
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ page: String(nextPage), limit: "15" });
    if (selected) {
      params.set("track", selected.track);
      params.set("status", selected.status);
      if (selected.track === "dagi" && selected.periodDays) {
        params.set("period", String(selected.periodDays));
      }
    }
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
    void load(1, null);
  }, [load]);

  function choose(next: Selection) {
    const same =
      selection?.track === next.track &&
      selection.status === next.status &&
      selection.periodDays === next.periodDays;
    const selected = same ? null : next;
    setSelection(selected);
    void load(1, selected);
  }

  const scopeLabel =
    session.role === "superadmin"
      ? "All police stations"
      : session.policeStationName
        ? session.policeStationName
        : "Your thana";

  return (
    <section className="w-full space-y-6">
      <PageHeader
        title="Verification Dashboard"
        subtitle={`${scopeLabel} — criminal verification, and Dagi verification by every period (मासिक, त्रैमासिक, छमाही, वार्षिक). Due soon means the next check is within 7 days.`}
      />

      {error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      ) : null}

      <Card
        title="Criminal verification"
        subtitle={
          data
            ? `${data.criminalPeriodLabel} · ${data.criminal.total} people`
            : "Loading period…"
        }
      >
        <StatusGrid
          counts={data?.criminal}
          loading={loading && !data}
          activeStatus={selection?.track === "criminal" ? selection.status : null}
          onSelect={(status) => choose({ track: "criminal", status })}
        />
      </Card>

      <section className="space-y-3">
        <header>
          <h2 className="text-lg font-semibold text-slate-900">
            Dagi verification by period
          </h2>
          <p className="text-sm text-[var(--color-muted)]">
            Each Dagi is counted in the interval set on their record.
          </p>
        </header>
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {(data?.dagiPeriods ?? PLACEHOLDER_PERIODS).map((period) => (
            <PeriodCard
              key={period.key}
              period={period}
              activeStatus={
                selection?.track === "dagi" && selection.periodDays === period.days
                  ? selection.status
                  : null
              }
              onSelect={(status) =>
                choose({ track: "dagi", status, periodDays: period.days })
              }
            />
          ))}
        </section>
      </section>

      <Card
        title={selection ? selectionTitle(selection, data) : "Records"}
        subtitle={
          selection
            ? `${data?.total ?? 0} matching records`
            : "Choose a status above to list the people in that group."
        }
        action={
          selection ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setSelection(null);
                void load(1, null);
              }}
            >
              Clear
            </Button>
          ) : null
        }
      >
        {!selection ? (
          <p className="text-sm text-[var(--color-muted)]">
            Overdue, due soon, up to date, and never verified are listed separately for the criminal period and for each Dagi period.
          </p>
        ) : loading ? (
          <p className="text-sm text-[var(--color-muted)]">Loading records…</p>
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

const PLACEHOLDER_PERIODS: DagiPeriodSummary[] = [
  { key: "monthly", days: 30, en: "Monthly", hi: "मासिक", counts: { total: 0, overdue: 0, due_soon: 0, current: 0, never: 0 } },
  { key: "quarterly", days: 90, en: "Quarterly", hi: "त्रैमासिक", counts: { total: 0, overdue: 0, due_soon: 0, current: 0, never: 0 } },
  { key: "half_yearly", days: 180, en: "Half-yearly (6 months)", hi: "छमाही", counts: { total: 0, overdue: 0, due_soon: 0, current: 0, never: 0 } },
  { key: "yearly", days: 365, en: "Yearly", hi: "वार्षिक", counts: { total: 0, overdue: 0, due_soon: 0, current: 0, never: 0 } },
];

function selectionTitle(selection: Selection, data: VerificationDashboard | null) {
  const status = VERIFICATION_STATUS_LABELS[selection.status].en;
  if (selection.track === "criminal") {
    return `Criminal · ${status}`;
  }
  const period = data?.dagiPeriods.find((p) => p.days === selection.periodDays);
  return `Dagi · ${period ? `${period.en} / ${period.hi}` : "Period"} · ${status}`;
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

function PeriodCard({
  period,
  activeStatus,
  onSelect,
}: {
  period: DagiPeriodSummary;
  activeStatus: VerificationStatus | null;
  onSelect: (status: VerificationStatus) => void;
}) {
  return (
    <article className="rounded-xl border border-[var(--color-border)] bg-white p-4 shadow-sm">
      <header className="mb-3">
        <h3 className="font-semibold text-slate-900">
          {period.en} / {period.hi}
        </h3>
        <p className="text-xs text-[var(--color-muted)]">
          {period.days} days · {period.counts.total} Dagi
        </p>
      </header>
      <section className="grid grid-cols-2 gap-2">
        {STATUS_ORDER.map((status) => (
          <StatusButton
            key={status}
            status={status}
            count={period.counts[status]}
            active={activeStatus === status}
            onClick={() => onSelect(status)}
          />
        ))}
      </section>
    </article>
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
    return <p className="text-sm text-[var(--color-muted)]">No records in this group.</p>;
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
              <DataTableCell>{row.periodLabel}</DataTableCell>
              <DataTableCell>
                <Badge variant={VERIFICATION_STATUS_LABELS[row.status].variant}>
                  {VERIFICATION_STATUS_LABELS[row.status].en}
                </Badge>
              </DataTableCell>
              <DataTableCell>
                {row.lastVerifiedAt ? formatDateTimeDisplay(row.lastVerifiedAt) : "—"}
              </DataTableCell>
              <DataTableCell>
                {row.nextVerificationDue
                  ? formatDateTimeDisplay(row.nextVerificationDue)
                  : "—"}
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
