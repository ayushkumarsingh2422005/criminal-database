"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend as ChartLegend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CRIME_HEADS } from "@/lib/crime-heads";
import { useVerificationSettings } from "@/lib/hooks/use-verification-settings";
import type { LookupItem } from "@/lib/hooks/use-lookups";
import {
  BlockCard,
  FilterSelect,
  Legend,
  PALETTE,
  RECORD_TYPE_OPTIONS,
  STATUS_COLORS,
  STATUS_OPTIONS,
  StatTile,
  TOP_N_OPTIONS,
  VERIFICATION_COLORS,
  searchHref,
  useDashboardBlock,
  type Option,
} from "./DashboardKit";

type Stations = LookupItem[];

const HEAD_OPTIONS: Option[] = [
  { value: "all", label: "All crime heads" },
  ...CRIME_HEADS.map((head) => ({ value: head.id, label: head.en })),
];

function thanaOptions(stations: Stations): Option[] {
  return [
    { value: "all", label: "All thanas" },
    ...stations.map((station) => ({ value: station.id, label: station.name })),
  ];
}

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function monthLabel(month: string) {
  const [year, m] = month.split("-");
  return `${MONTH_NAMES[Number(m) - 1] ?? m} ${String(year).slice(2)}`;
}

const CLICKABLE = { cursor: "pointer" } as const;

/* ───────────────────────── Headline totals ───────────────────────── */

export function TotalsBlock({ stations }: { stations: Stations }) {
  const router = useRouter();
  const [thana, setThana] = useState("all");
  const [crimeHead, setCrimeHead] = useState("all");
  const { data, loading, error } = useDashboardBlock("totals", { thana, crimeHead });
  const link = (extra: Record<string, string>) => searchHref({ thana, crimeHead, ...extra });

  const statusData = (data?.byStatus ?? []).filter((s) => s.count > 0);

  return (
    <BlockCard
      title="People overview"
      subtitle="Everyone you can see, by type and status. Click a slice to open the list."
      loading={loading}
      error={error}
      empty={data?.total === 0}
      href={link({})}
      hrefLabel="Open search"
      className="lg:col-span-12"
      filters={
        <>
          <FilterSelect label="Thana" value={thana} onChange={setThana} options={thanaOptions(stations)} />
          <FilterSelect label="Crime head" value={crimeHead} onChange={setCrimeHead} options={HEAD_OPTIONS} />
        </>
      }
    >
      <div className="grid gap-3 md:grid-cols-3">
        <div className="grid grid-cols-3 gap-2 md:grid-cols-1">
          <StatTile label="Total people" value={data?.total ?? 0} href={link({})} tone="blue" />
          <StatTile
            label="Criminals"
            value={data?.byType.criminal ?? 0}
            href={link({ recordType: "criminal" })}
          />
          <StatTile
            label="Also Dagi"
            value={data?.byType.dagi ?? 0}
            href={link({ recordType: "dagi" })}
            tone="amber"
          />
        </div>
        <div className="h-60 md:col-span-1">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={statusData}
                dataKey="count"
                nameKey="en"
                innerRadius={55}
                outerRadius={90}
                paddingAngle={2}
                onClick={(_, index) => {
                  const row = statusData[index];
                  if (row) router.push(link({ criminalStatus: row.value }));
                }}
              >
                {statusData.map((row) => (
                  <Cell key={row.value} fill={STATUS_COLORS[row.value] ?? "#64748b"} style={CLICKABLE} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="self-center">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">By status</p>
          <Legend
            items={(data?.byStatus ?? []).map((s) => ({
              label: `${s.en} / ${s.hi}`,
              color: STATUS_COLORS[s.value] ?? "#64748b",
              value: s.count,
            }))}
          />
        </div>
      </div>
    </BlockCard>
  );
}

/* ───────────────────────── Crime heads ───────────────────────── */

export function CrimeHeadsBlock({ stations }: { stations: Stations }) {
  const router = useRouter();
  const [thana, setThana] = useState("all");
  const [recordType, setRecordType] = useState("all");
  const [criminalStatus, setCriminalStatus] = useState("all");
  const { data, loading, error } = useDashboardBlock("crimeHeads", {
    thana,
    recordType,
    criminalStatus,
  });
  const items = data?.items ?? [];

  return (
    <BlockCard
      title="Crime head wise"
      subtitle="Cases by crime head. With a thana selected, only cases registered at that thana are counted."
      loading={loading}
      error={error}
      empty={items.length === 0}
      className="lg:col-span-7"
      filters={
        <>
          <FilterSelect label="Thana" value={thana} onChange={setThana} options={thanaOptions(stations)} />
          <FilterSelect label="Type" value={recordType} onChange={setRecordType} options={RECORD_TYPE_OPTIONS} />
          <FilterSelect label="Status" value={criminalStatus} onChange={setCriminalStatus} options={STATUS_OPTIONS} />
        </>
      }
    >
      <div style={{ height: Math.max(260, items.length * 30 + 40) }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={items} layout="vertical" margin={{ left: 8, right: 24 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" allowDecimals={false} />
            <YAxis type="category" dataKey="en" width={110} tick={{ fontSize: 11 }} />
            <Tooltip
              formatter={(value, _name, item) => [
                `${value} cases · ${(item?.payload as { people?: number })?.people ?? 0} people`,
                "",
              ]}
            />
            <Bar
              dataKey="cases"
              radius={[0, 4, 4, 0]}
              onClick={(_, index) => {
                const row = items[index];
                if (row && row.id !== "unclassified") {
                  router.push(searchHref({ crimeHead: row.id, thana, recordType, criminalStatus }));
                }
              }}
            >
              {items.map((row, i) => (
                <Cell key={row.id} fill={PALETTE[i % PALETTE.length]} style={CLICKABLE} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </BlockCard>
  );
}

/* ───────────────────────── Verification ───────────────────────── */

export function VerificationBlock({ stations }: { stations: Stations }) {
  const router = useRouter();
  const [thana, setThana] = useState("all");
  const [recordType, setRecordType] = useState("all");
  const [months, setMonths] = useState("6");
  const [intervalDays, setIntervalDays] = useState("all");
  const { intervals: intervalChoices } = useVerificationSettings();
  const { data, loading, error } = useDashboardBlock("verification", {
    thana,
    recordType,
    months,
    interval: intervalDays,
  });

  /** Plain verification list when nothing is customised, otherwise Search with the same filters. */
  function openStatus(statusId: string) {
    const customised = thana !== "all" || recordType !== "all" || intervalDays !== "all";
    if (!customised) {
      router.push(`/verification?status=${statusId}`);
      return;
    }
    router.push(
      searchHref({
        thana,
        recordType,
        verificationStatus: statusId,
        verificationInterval: intervalDays,
      })
    );
  }

  const statusRows = data
    ? [
        { id: "overdue", label: "Overdue", count: data.status.overdue },
        { id: "due_soon", label: "Due soon", count: data.status.due_soon },
        { id: "current", label: "Up to date", count: data.status.current },
        { id: "never", label: "Never verified", count: data.status.never },
      ]
    : [];

  return (
    <BlockCard
      title="Verification health"
      subtitle={
        data
          ? data.frequencyDays == null
            ? `Each record is judged by its own interval (default ${data.defaultFrequencyDays} days). Click a slice to see who.`
            : `Previewing a ${data.frequencyDays}-day interval for everyone. Click a slice to see who.`
          : "Loading…"
      }
      loading={loading}
      error={error}
      empty={data?.total === 0}
      href="/verification"
      hrefLabel="Verification page"
      className="lg:col-span-12"
      filters={
        <>
          <FilterSelect label="Thana" value={thana} onChange={setThana} options={thanaOptions(stations)} />
          <FilterSelect label="Type" value={recordType} onChange={setRecordType} options={RECORD_TYPE_OPTIONS} />
          <FilterSelect
            label="Interval"
            value={intervalDays}
            onChange={setIntervalDays}
            options={[
              { value: "all", label: "Each record's own" },
              ...intervalChoices.map((days) => ({
                value: String(days),
                label: `Every ${days} days`,
              })),
            ]}
          />
          <FilterSelect
            label="Trend"
            value={months}
            onChange={setMonths}
            options={[
              { value: "3", label: "Last 3 months" },
              { value: "6", label: "Last 6 months" },
              { value: "12", label: "Last 12 months" },
            ]}
          />
        </>
      }
    >
      <div className="grid gap-3 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <div className="h-44">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusRows}
                  dataKey="count"
                  nameKey="label"
                  innerRadius={45}
                  outerRadius={80}
                  paddingAngle={2}
                  onClick={(_, index) => {
                    const row = statusRows[index];
                    if (row) openStatus(row.id);
                  }}
                >
                  {statusRows.map((row) => (
                    <Cell
                      key={row.id}
                      fill={VERIFICATION_COLORS[row.id as keyof typeof VERIFICATION_COLORS]}
                      style={CLICKABLE}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <Legend
            items={statusRows.map((row) => ({
              label: row.label,
              color: VERIFICATION_COLORS[row.id as keyof typeof VERIFICATION_COLORS],
              value: row.count,
            }))}
          />
        </div>
        <div className="lg:col-span-3">
          <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Verifications done per month
          </p>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.monthly ?? []}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="month" tickFormatter={monthLabel} tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip labelFormatter={(label) => monthLabel(String(label))} />
                <ChartLegend />
                <Bar dataKey="verifications" name="Verifications" fill="#0f2e5a" radius={[4, 4, 0, 0]} />
                <Bar dataKey="withLocation" name="With GPS location" fill="#16a34a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </BlockCard>
  );
}

/* ───────────────────────── Thana wise ───────────────────────── */

export function ThanaBlock() {
  const router = useRouter();
  const [mode, setMode] = useState("address");
  const [crimeHead, setCrimeHead] = useState("all");
  const [recordType, setRecordType] = useState("all");
  const [criminalStatus, setCriminalStatus] = useState("all");
  const [limit, setLimit] = useState("10");
  const { data, loading, error } = useDashboardBlock("thana", {
    mode,
    crimeHead,
    recordType,
    criminalStatus,
    limit,
  });
  const items = data?.items ?? [];

  return (
    <BlockCard
      title="Thana wise"
      subtitle={
        mode === "address"
          ? "People by the thana of their address. Click a bar to open the list."
          : "Cases by the thana where they are registered."
      }
      loading={loading}
      error={error}
      empty={items.length === 0}
      className="lg:col-span-6"
      filters={
        <>
          <FilterSelect
            label="Count by"
            value={mode}
            onChange={setMode}
            options={[
              { value: "address", label: "Address thana (people)" },
              { value: "case", label: "Case thana (cases)" },
            ]}
          />
          <FilterSelect label="Crime head" value={crimeHead} onChange={setCrimeHead} options={HEAD_OPTIONS} />
          <FilterSelect label="Type" value={recordType} onChange={setRecordType} options={RECORD_TYPE_OPTIONS} />
          <FilterSelect label="Status" value={criminalStatus} onChange={setCriminalStatus} options={STATUS_OPTIONS} />
          <FilterSelect label="Show" value={limit} onChange={setLimit} options={TOP_N_OPTIONS} />
        </>
      }
    >
      <div style={{ height: Math.max(260, items.length * 30 + 40) }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={items} layout="vertical" margin={{ left: 8, right: 24 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" allowDecimals={false} />
            <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 11 }} />
            <Tooltip
              formatter={(value, _name, item) => [
                mode === "case"
                  ? `${value} cases · ${(item?.payload as { people?: number })?.people ?? 0} people`
                  : `${value} people`,
                "",
              ]}
            />
            <Bar
              dataKey="count"
              fill="#0ea5e9"
              radius={[0, 4, 4, 0]}
              style={CLICKABLE}
              onClick={(_, index) => {
                const row = items[index];
                if (!row || row.id === "none") return;
                router.push(
                  searchHref({
                    ...(mode === "address" ? { addressPoliceStation: row.id } : { historyCasePS: row.id }),
                    crimeHead,
                    recordType,
                    criminalStatus,
                  })
                );
              }}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </BlockCard>
  );
}

/* ───────────────────────── Geography ───────────────────────── */

const GEO_COLORS: Record<string, string> = {
  ramgarh: "#16a34a",
  jharkhand: "#7c3aed",
  outside: "#f59e0b",
  unknown: "#94a3b8",
};

export function GeographyBlock({ stations }: { stations: Stations }) {
  const router = useRouter();
  const [thana, setThana] = useState("all");
  const [recordType, setRecordType] = useState("all");
  const [criminalStatus, setCriminalStatus] = useState("all");
  const [limit, setLimit] = useState("10");
  const { data, loading, error } = useDashboardBlock("geography", {
    thana,
    recordType,
    criminalStatus,
    limit,
  });
  const buckets = (data?.buckets ?? []).filter((b) => b.count > 0);
  const districts = data?.topDistricts ?? [];

  return (
    <BlockCard
      title="Where they live"
      subtitle="By district of the permanent address (present address if missing)."
      loading={loading}
      error={error}
      empty={data?.total === 0}
      className="lg:col-span-6"
      filters={
        <>
          <FilterSelect label="Thana" value={thana} onChange={setThana} options={thanaOptions(stations)} />
          <FilterSelect label="Type" value={recordType} onChange={setRecordType} options={RECORD_TYPE_OPTIONS} />
          <FilterSelect label="Status" value={criminalStatus} onChange={setCriminalStatus} options={STATUS_OPTIONS} />
          <FilterSelect label="Districts" value={limit} onChange={setLimit} options={TOP_N_OPTIONS} />
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={buckets} dataKey="count" nameKey="label" innerRadius={38} outerRadius={70} paddingAngle={2}>
                  {buckets.map((b) => (
                    <Cell key={b.id} fill={GEO_COLORS[b.id]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <Legend
            items={(data?.buckets ?? []).map((b) => ({
              label: b.label,
              color: GEO_COLORS[b.id] ?? "#64748b",
              value: b.count,
            }))}
          />
        </div>
        <div style={{ height: Math.max(220, districts.length * 28 + 30) }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={districts} layout="vertical" margin={{ left: 4, right: 16 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" allowDecimals={false} />
              <YAxis type="category" dataKey="district" width={90} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar
                dataKey="count"
                name="People"
                fill="#7c3aed"
                radius={[0, 4, 4, 0]}
                style={CLICKABLE}
                onClick={(_, index) => {
                  const row = districts[index];
                  if (row) router.push(searchHref({ district: row.district, recordType, criminalStatus }));
                }}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </BlockCard>
  );
}

/* ───────────────────────── Cases by year ───────────────────────── */

export function YearsBlock({ stations }: { stations: Stations }) {
  const router = useRouter();
  const [thana, setThana] = useState("all");
  const [crimeHead, setCrimeHead] = useState("all");
  const [recordType, setRecordType] = useState("all");
  const [range, setRange] = useState("10");
  const { data, loading, error } = useDashboardBlock("years", { thana, crimeHead, recordType, range });
  const items = data?.items ?? [];

  return (
    <BlockCard
      title="Cases by year"
      subtitle="Cases by the year on the criminal history. Click a point to list those people."
      loading={loading}
      error={error}
      empty={(data?.totalCases ?? 0) === 0}
      className="lg:col-span-12"
      filters={
        <>
          <FilterSelect label="Thana" value={thana} onChange={setThana} options={thanaOptions(stations)} />
          <FilterSelect label="Crime head" value={crimeHead} onChange={setCrimeHead} options={HEAD_OPTIONS} />
          <FilterSelect label="Type" value={recordType} onChange={setRecordType} options={RECORD_TYPE_OPTIONS} />
          <FilterSelect
            label="Years"
            value={range}
            onChange={setRange}
            options={[
              { value: "5", label: "Last 5 years" },
              { value: "10", label: "Last 10 years" },
              { value: "20", label: "Last 20 years" },
            ]}
          />
        </>
      }
    >
      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={items}
            style={CLICKABLE}
            onClick={(state) => {
              const row = items[Number(state?.activeTooltipIndex)];
              if (row) router.push(searchHref({ historyYear: row.year, crimeHead, recordType }));
            }}
          >
            <defs>
              <linearGradient id="casesFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0f2e5a" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#0f2e5a" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="year" tick={{ fontSize: 11 }} />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Area type="monotone" dataKey="cases" name="Cases" stroke="#0f2e5a" strokeWidth={2} fill="url(#casesFill)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </BlockCard>
  );
}

/* ───────────────────────── Age groups ───────────────────────── */

export function AgeBlock({ stations }: { stations: Stations }) {
  const [thana, setThana] = useState("all");
  const [crimeHead, setCrimeHead] = useState("all");
  const [recordType, setRecordType] = useState("all");
  const [criminalStatus, setCriminalStatus] = useState("all");
  const { data, loading, error } = useDashboardBlock("age", { thana, crimeHead, recordType, criminalStatus });
  const items = data?.items ?? [];

  return (
    <BlockCard
      title="Age groups"
      subtitle="From the date of birth on record."
      loading={loading}
      error={error}
      empty={data?.total === 0}
      className="lg:col-span-5"
      filters={
        <>
          <FilterSelect label="Thana" value={thana} onChange={setThana} options={thanaOptions(stations)} />
          <FilterSelect label="Crime head" value={crimeHead} onChange={setCrimeHead} options={HEAD_OPTIONS} />
          <FilterSelect label="Type" value={recordType} onChange={setRecordType} options={RECORD_TYPE_OPTIONS} />
          <FilterSelect label="Status" value={criminalStatus} onChange={setCriminalStatus} options={STATUS_OPTIONS} />
        </>
      }
    >
      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={items}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 10 }} interval={0} />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="count" name="People" radius={[4, 4, 0, 0]}>
              {items.map((row, i) => (
                <Cell key={row.id} fill={row.id === "unknown" ? "#94a3b8" : PALETTE[i % PALETTE.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </BlockCard>
  );
}

/* ───────────────────────── IO workload ───────────────────────── */

export function IoBlock({ stations }: { stations: Stations }) {
  const [thana, setThana] = useState("all");
  const [recordType, setRecordType] = useState("all");
  const [criminalStatus, setCriminalStatus] = useState("all");
  const [limit, setLimit] = useState("10");
  const { data, loading, error } = useDashboardBlock("io", { thana, recordType, criminalStatus, limit });
  const items = data?.items ?? [];

  return (
    <BlockCard
      title="Investigation officer workload"
      subtitle={
        data ? `${data.unassigned.toLocaleString("en-IN")} people have no officer assigned.` : "Loading…"
      }
      loading={loading}
      error={error}
      empty={items.length === 0}
      href="/investigation-officers"
      hrefLabel="Officers"
      className="lg:col-span-6"
      filters={
        <>
          <FilterSelect label="Thana" value={thana} onChange={setThana} options={thanaOptions(stations)} />
          <FilterSelect label="Type" value={recordType} onChange={setRecordType} options={RECORD_TYPE_OPTIONS} />
          <FilterSelect label="Status" value={criminalStatus} onChange={setCriminalStatus} options={STATUS_OPTIONS} />
          <FilterSelect label="Show" value={limit} onChange={setLimit} options={TOP_N_OPTIONS} />
        </>
      }
    >
      <div style={{ height: Math.max(240, items.length * 30 + 40) }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={items} layout="vertical" margin={{ left: 8, right: 24 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} />
            <XAxis type="number" allowDecimals={false} />
            <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11 }} />
            <Tooltip />
            <Bar dataKey="count" name="People assigned" fill="#0d9488" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </BlockCard>
  );
}

/* ───────────────────────── Transfers ───────────────────────── */

const TRANSFER_COLORS = {
  pending: "#f59e0b",
  accepted: "#16a34a",
  rejected: "#dc2626",
  cancelled: "#94a3b8",
} as const;

export function TransfersBlock({ isSuperAdmin }: { isSuperAdmin: boolean }) {
  const router = useRouter();
  const [months, setMonths] = useState("6");
  const [direction, setDirection] = useState("all");
  const { data, loading, error } = useDashboardBlock("transfers", { months, direction });

  const rows = data
    ? (Object.keys(TRANSFER_COLORS) as (keyof typeof TRANSFER_COLORS)[]).map((key) => ({
        id: key,
        label: key.charAt(0).toUpperCase() + key.slice(1),
        count: data.status[key],
      }))
    : [];

  return (
    <BlockCard
      title="Transfers"
      subtitle="Transfer requests between thanas."
      loading={loading}
      error={error}
      empty={data?.total === 0}
      href={isSuperAdmin ? undefined : "/transfer"}
      hrefLabel="Transfers"
      className="lg:col-span-6"
      filters={
        <>
          <FilterSelect
            label="Period"
            value={months}
            onChange={setMonths}
            options={[
              { value: "3", label: "Last 3 months" },
              { value: "6", label: "Last 6 months" },
              { value: "12", label: "Last 12 months" },
            ]}
          />
          {isSuperAdmin ? null : (
            <FilterSelect
              label="Direction"
              value={direction}
              onChange={setDirection}
              options={[
                { value: "all", label: "Incoming and outgoing" },
                { value: "incoming", label: "Incoming" },
                { value: "outgoing", label: "Outgoing" },
              ]}
            />
          )}
        </>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <div className="h-40">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={rows.filter((r) => r.count > 0)}
                  dataKey="count"
                  nameKey="label"
                  innerRadius={38}
                  outerRadius={70}
                  paddingAngle={2}
                  onClick={() => {
                    if (!isSuperAdmin) router.push("/transfer");
                  }}
                >
                  {rows
                    .filter((r) => r.count > 0)
                    .map((r) => (
                      <Cell key={r.id} fill={TRANSFER_COLORS[r.id]} style={isSuperAdmin ? undefined : CLICKABLE} />
                    ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <Legend
            items={rows.map((r) => ({ label: r.label, color: TRANSFER_COLORS[r.id], value: r.count }))}
          />
        </div>
        <div className="h-48">
          <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Requests per month
          </p>
          <ResponsiveContainer width="100%" height="90%">
            <BarChart data={data?.monthly ?? []}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tickFormatter={monthLabel} tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} />
              <Tooltip labelFormatter={(label) => monthLabel(String(label))} />
              <Bar dataKey="requests" name="Requests" fill="#0f2e5a" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </BlockCard>
  );
}
