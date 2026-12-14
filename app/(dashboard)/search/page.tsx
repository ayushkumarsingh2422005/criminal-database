"use client";

import { FormEvent, useEffect, useState } from "react";
import { FaFileCsv, FaFilter, FaMagnifyingGlass, FaXmark } from "react-icons/fa6";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { Drawer } from "@/components/ui/Drawer";
import { Modal } from "@/components/ui/Modal";
import { IconButton } from "@/components/ui/IconButton";
import { IconChevronLeft, IconChevronRight } from "@/components/ui/icons";
import { Collapsible } from "@/components/ui/Collapsible";
import { CriminalTable } from "@/components/criminals/CriminalTable";
import { CsvExportPanel } from "@/components/criminals/CsvExportPanel";
import { fieldLabel } from "@/lib/criminal-fields";
import { EXTENDED_FIELDS, extLabel } from "@/lib/criminal-extended-fields";
import { DistrictField } from "@/components/criminals/DistrictField";
import {
  emptySearchFilters,
  filtersToSearchParams,
  type CriminalSearchFilters,
} from "@/lib/criminal-search-filters";
import {
  OTHER_DISTRICT_VALUE,
  resolveDistrictForSave,
} from "@/lib/jharkhand-districts";
import { criminalStatusSelectOptions } from "@/lib/criminal-status";
import { recordTypeSelectOptions } from "@/lib/record-type";
import { useCaseTypes, usePoliceStations } from "@/lib/hooks/use-lookups";
import { CRIME_HEADS } from "@/lib/crime-heads";
import { useVerificationSettings } from "@/lib/hooks/use-verification-settings";
import { useAppSession } from "@/components/session/SessionProvider";
import type { CriminalRecord } from "@/lib/criminal-mapper";

type FilterKey = keyof CriminalSearchFilters;

const VERIFICATION_STATUS_LABELS: Record<string, string> = {
  overdue: "Overdue",
  due_soon: "Due soon",
  current: "Up to date",
  never: "Never verified",
};

/** Filters that already have their own box in the top bar (not repeated as chips). */
const BAR_KEYS: FilterKey[] = ["name", "pid"];

const isSet = (value: string | undefined) => !!value && value !== "all" && value !== "any";

/** Strip "English / हिंदी" labels down to the English part for chips. */
const shortLabel = (label: string) => label.split(" / ")[0]!.replace(/\s*\(.*\)$/, "");

export default function SearchPage() {
  const session = useAppSession();
  const { intervals: intervalChoices } = useVerificationSettings();
  const isIo = session.role === "io";
  const isAdminLevel = session.role === "admin" || session.role === "superadmin";

  // `filters` is what the panel is editing; `applied` is what the results show.
  const [filters, setFilters] = useState<CriminalSearchFilters>(emptySearchFilters);
  const [applied, setApplied] = useState<CriminalSearchFilters>(emptySearchFilters);
  const [districtSelect, setDistrictSelect] = useState("");
  const [districtCustom, setDistrictCustom] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [items, setItems] = useState<CriminalRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [limit, setLimit] = useState(10);
  const { items: caseTypes } = useCaseTypes();
  const { items: policeStations } = usePoliceStations();
  const { items: allPoliceStations } = usePoliceStations({ all: true });

  const set =
    (key: FilterKey) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      setFilters((f) => ({ ...f, [key]: e.target.value }));

  async function fetchResults(p = 1, activeFilters = applied, activeLimit = limit) {
    setApplied(activeFilters);
    setLoading(true);
    const params = filtersToSearchParams(activeFilters, p, activeLimit);
    const res = await fetch(`/api/criminals?${params}`);
    const data = await res.json();
    setLoading(false);
    if (res.ok) {
      setItems(data.items);
      setTotalPages(data.totalPages);
      setTotal(data.total ?? 0);
      setPage(data.page);
    }
  }

  useEffect(() => {
    // Links from the dashboard open the search with filters already applied.
    const fromUrl = new URLSearchParams(window.location.search);
    const initial = emptySearchFilters();
    let hasUrlFilters = false;
    (
      [
        "thana",
        "crimeHead",
        "recordType",
        "criminalStatus",
        "district",
        "historyYear",
        "historyCasePS",
        "addressPoliceStation",
        "verificationStatus",
        "verificationInterval",
        "notVerifiedDays",
      ] as const
    ).forEach((key) => {
      const value = fromUrl.get(key);
      if (value) {
        initial[key] = value;
        hasUrlFilters = true;
      }
    });
    if (hasUrlFilters) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFilters(initial);
      if (initial.district) setDistrictSelect(initial.district);
      fetchResults(1, initial);
      return;
    }
    fetchResults(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSearch(e?: FormEvent) {
    e?.preventDefault();
    const next = { ...filters, district: resolveDistrictForSave(districtSelect, districtCustom) };
    setFilters(next);
    setDrawerOpen(false);
    fetchResults(1, next);
  }

  function handleReset() {
    const cleared = emptySearchFilters();
    setFilters(cleared);
    setDistrictSelect("");
    setDistrictCustom("");
    setPage(1);
    fetchResults(1, cleared);
  }

  // ── Applied-filter chips ───────────────────────────────────────────────
  const stationName = (id: string) => allPoliceStations.find((s) => s.id === id)?.name ?? id;
  const optionLabel = (options: { value: string; label: string }[], value: string) =>
    shortLabel(options.find((o) => o.value === value)?.label ?? value);

  const chipDefs: { key: FilterKey; label: string; show: (v: string) => string }[] = [
    { key: "recordType", label: "Type", show: (v) => optionLabel(recordTypeSelectOptions(), v) },
    { key: "criminalStatus", label: "Status", show: (v) => optionLabel(criminalStatusSelectOptions(), v) },
    { key: "thana", label: "Thana", show: stationName },
    { key: "crimeHead", label: "Crime head", show: (v) => CRIME_HEADS.find((h) => h.id === v)?.en ?? v },
    { key: "mobileNumber", label: "Mobile", show: (v) => v },
    { key: "fatherName", label: "Father", show: (v) => v },
    { key: "aadhaarNumber", label: "Aadhaar", show: (v) => v },
    { key: "addressPoliceStation", label: "Address PS", show: stationName },
    {
      key: "addressType",
      label: "Address",
      show: (v) => (v === "permanent" ? "Permanent only" : "Present only"),
    },
    { key: "district", label: "District", show: (v) => v },
    { key: "verificationStatus", label: "Verification", show: (v) => VERIFICATION_STATUS_LABELS[v] ?? v },
    { key: "verificationInterval", label: "Interval", show: (v) => `Every ${v} days` },
    { key: "notVerifiedDays", label: "Not verified for", show: (v) => `> ${v} days` },
    { key: "historyCrimeType", label: "Case type", show: (v) => v },
    { key: "historyYear", label: "Year", show: (v) => v },
    { key: "sectionAct", label: "Section/Act", show: (v) => v },
    { key: "historyCasePS", label: "Case PS", show: stationName },
    { key: "vehicleNumber", label: "Vehicle", show: (v) => v },
    { key: "identificationMarks", label: "Marks", show: (v) => v },
    { key: "associateName", label: "Associate", show: (v) => v },
    { key: "associateMobile", label: "Associate mobile", show: (v) => v },
    { key: "associateAadhaar", label: "Associate Aadhaar", show: (v) => v },
    { key: "bailerName", label: "Bailer", show: (v) => v },
  ];

  const chips = chipDefs
    .filter((def) => !BAR_KEYS.includes(def.key) && isSet(applied[def.key]))
    // The address-type choice only matters together with an address station.
    .filter((def) => def.key !== "addressType" || isSet(applied.addressPoliceStation))
    .map((def) => ({ key: def.key, label: def.label, value: def.show(applied[def.key]) }));

  function removeChip(key: FilterKey) {
    const blank = emptySearchFilters();
    const next = { ...applied, [key]: blank[key] };
    if (key === "addressPoliceStation") next.addressType = blank.addressType;
    if (key === "district") {
      setDistrictSelect("");
      setDistrictCustom("");
    }
    setFilters(next);
    fetchResults(1, next);
  }

  // ── Counts shown in the drawer ──────────────────────────────────────────
  const countSet = (keys: FilterKey[]) => keys.filter((key) => isSet(filters[key])).length;
  const personalCount =
    countSet(["fatherName", "aadhaarNumber", "addressPoliceStation", "addressType"]) +
    (districtSelect ? 1 : 0);
  const verificationCount = countSet(["verificationStatus", "verificationInterval", "notVerifiedDays"]);
  const historyCount = countSet(["historyCrimeType", "historyYear", "sectionAct", "historyCasePS"]);
  const vehicleCount = countSet(["vehicleNumber", "identificationMarks"]);
  const associatesCount = countSet([
    "associateName",
    "associateMobile",
    "associateAadhaar",
    "bailerName",
  ]);

  return (
    <section className="w-full space-y-2">
      <Card className="overflow-hidden [&>section]:p-0">
        {/* Toolbar: title, quick search, filters */}
        <form
          onSubmit={handleSearch}
          className="flex flex-wrap items-end gap-2 border-b border-[var(--color-border)] bg-slate-50/60 px-3 py-2.5"
        >
          <div className="mr-2 min-w-[9rem] self-center">
            <h1 className="text-lg font-bold leading-tight tracking-tight text-[var(--color-navy)]">
              Search Criminals
            </h1>
            <p className="text-[11px] text-[var(--color-muted)]">
              {isIo ? "Assigned to you" : session.role === "admin" ? (session.policeStationName ?? "Your thana") : "All records"}
            </p>
          </div>
          <div className="min-w-[10rem] flex-1">
            <Input
              label={fieldLabel("name")}
              value={filters.name}
              onChange={set("name")}
              placeholder="Name"
            />
          </div>
          <div className="min-w-[10rem] flex-1">
            <Input
              label="PID / Dagi Number"
              value={filters.pid}
              onChange={set("pid")}
              placeholder="PID or Dagi number"
            />
          </div>
          <Button type="submit">
            <FaMagnifyingGlass className="h-3.5 w-3.5" aria-hidden />
            Search
          </Button>
          <Button type="button" variant="outline" onClick={() => setDrawerOpen(true)}>
            <FaFilter className="h-3.5 w-3.5" aria-hidden />
            Filters
            {chips.length > 0 ? (
              <span className="rounded-full bg-[var(--color-primary)] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                {chips.length}
              </span>
            ) : null}
          </Button>
        </form>

        {/* Status line: applied filters on the left, count and page size on the right */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-b border-[var(--color-border)] px-3 py-1.5">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
            {chips.length > 0 ? (
              <>
                <span className="text-[10px] font-bold uppercase tracking-wide text-[var(--color-muted)]">
                  Applied
                </span>
                {chips.map((chip) => (
                  <span
                    key={chip.key}
                    className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 py-0.5 pl-2.5 pr-1 text-xs text-sky-900"
                  >
                    <span className="text-sky-700">{chip.label}:</span>
                    <span className="font-semibold">{chip.value}</span>
                    <button
                      type="button"
                      onClick={() => removeChip(chip.key)}
                      aria-label={`Remove ${chip.label} filter`}
                      className="rounded-full p-1 text-sky-700 transition hover:bg-sky-200"
                    >
                      <FaXmark className="h-2.5 w-2.5" />
                    </button>
                  </span>
                ))}
                <button
                  type="button"
                  onClick={handleReset}
                  className="ml-1 text-xs font-medium text-[var(--color-primary)] hover:underline"
                >
                  Clear all
                </button>
              </>
            ) : (
              <span className="text-xs text-[var(--color-muted)]">No filters applied</span>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-3 text-xs text-slate-600">
            <span className="font-semibold text-slate-800">
              {loading
                ? "Searching…"
                : `${total.toLocaleString("en-IN")} record${total === 1 ? "" : "s"}`}
            </span>
            <label className="flex items-center gap-1.5">
              Show
              <select
                value={limit}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setLimit(next);
                  fetchResults(1, applied, next);
                }}
                className="rounded border border-[var(--color-border)] bg-white px-1.5 py-0.5 text-xs"
              >
                {[10, 25, 50, 100].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Results: table runs edge to edge */}
        <CriminalTable items={items} loading={loading} linkToDetail flush />

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] px-3 py-2">
          <div className="flex items-center gap-1">
            <IconButton
              label="Previous page"
              variant="outline"
              disabled={page <= 1}
              onClick={() => fetchResults(page - 1)}
            >
              <IconChevronLeft />
            </IconButton>
            <span className="px-2 text-sm text-[var(--color-muted)]">
              Page {page} of {totalPages || 1}
            </span>
            <IconButton
              label="Next page"
              variant="outline"
              disabled={page >= totalPages}
              onClick={() => fetchResults(page + 1)}
            >
              <IconChevronRight />
            </IconButton>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={() => setExportOpen(true)}>
            <FaFileCsv className="h-3.5 w-3.5" aria-hidden />
            Export to CSV / CSV में निर्यात
          </Button>
        </footer>
      </Card>

      <Modal open={exportOpen} onClose={() => setExportOpen(false)} title="Export to CSV / CSV में निर्यात" size="lg">
        <CsvExportPanel filters={applied} resultCount={total} />
      </Modal>

      {/* Filters drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title="Filters"
        subtitle="खोज फ़िल्टर — applied filters appear above the results"
        footer={
          <>
            <Button type="button" variant="ghost" onClick={handleReset}>
              Reset all
            </Button>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setDrawerOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" form="search-filters">
                Apply filters
              </Button>
            </div>
          </>
        }
      >
        <form id="search-filters" onSubmit={handleSearch} className="space-y-3">
          <section className="grid gap-3 sm:grid-cols-2">
            <Select
              label={fieldLabel("recordType")}
              value={filters.recordType}
              onChange={set("recordType")}
              options={recordTypeSelectOptions()}
            />
            <Select
              label={fieldLabel("criminalStatus")}
              value={filters.criminalStatus}
              onChange={set("criminalStatus")}
              options={criminalStatusSelectOptions()}
            />
            {isAdminLevel ? (
              <>
                <Select
                  label="Thana / थाना"
                  value={filters.thana}
                  onChange={set("thana")}
                  options={[
                    { value: "", label: "All thanas / सभी थाना" },
                    ...allPoliceStations.map((s) => ({ value: s.id, label: s.name })),
                  ]}
                />
                <Select
                  label="Crime head / अपराध हेड"
                  value={filters.crimeHead}
                  onChange={set("crimeHead")}
                  options={[
                    { value: "", label: "All heads / सभी हेड" },
                    ...CRIME_HEADS.map((head) => ({
                      value: head.id,
                      label: `${head.en} / ${head.hi}`,
                    })),
                  ]}
                />
              </>
            ) : null}
            <Input
              label={fieldLabel("mobileNumber")}
              value={filters.mobileNumber}
              onChange={set("mobileNumber")}
            />
          </section>

          <Collapsible title="Verification" hint="सत्यापन" count={verificationCount} defaultOpen>
            <p className="mb-2 text-xs text-[var(--color-muted)]">
              Status follows each record&apos;s own interval unless you pick one to check everyone against.
            </p>
            <section className="grid gap-3 sm:grid-cols-2">
              <Select
                label="Status / स्थिति"
                value={filters.verificationStatus}
                onChange={set("verificationStatus")}
                options={[
                  { value: "all", label: "Any status / कोई भी" },
                  { value: "overdue", label: "Overdue / अतिदेय" },
                  { value: "due_soon", label: "Due soon / जल्द देय" },
                  { value: "current", label: "Up to date / अद्यतन" },
                  { value: "never", label: "Never verified / कभी नहीं" },
                ]}
              />
              <Select
                label="Check against interval"
                value={filters.verificationInterval}
                onChange={set("verificationInterval")}
                options={[
                  { value: "", label: "Each record's own" },
                  ...intervalChoices.map((days) => ({
                    value: String(days),
                    label: `Every ${days} days`,
                  })),
                ]}
              />
              <Input
                label="Not verified for more than (days)"
                value={filters.notVerifiedDays}
                onChange={set("notVerifiedDays")}
                placeholder="e.g. 45 (includes never verified)"
              />
            </section>
          </Collapsible>

          <Collapsible title="Personal & address" hint="व्यक्तिगत व पता" count={personalCount}>
            <section className="grid gap-3 sm:grid-cols-2">
              <Input
                label={fieldLabel("fatherName")}
                value={filters.fatherName}
                onChange={set("fatherName")}
              />
              <Input
                label={fieldLabel("aadhaarNumber")}
                value={filters.aadhaarNumber}
                onChange={set("aadhaarNumber")}
              />
              {!isIo && (
                <>
                  <Select
                    label={fieldLabel("addressPoliceStation")}
                    value={filters.addressPoliceStation}
                    onChange={set("addressPoliceStation")}
                    options={[
                      { value: "", label: "All police stations / सभी थाना" },
                      ...policeStations.map((s) => ({ value: s.id, label: s.name })),
                    ]}
                  />
                  <Select
                    label={fieldLabel("addressType")}
                    value={filters.addressType}
                    onChange={set("addressType")}
                    options={[
                      { value: "any", label: "Permanent or present / स्थायी या वर्तमान" },
                      { value: "permanent", label: "Permanent only / केवल स्थायी" },
                      { value: "present", label: "Present only / केवल वर्तमान" },
                    ]}
                  />
                </>
              )}
              <DistrictField
                label={fieldLabel("district")}
                districtSelect={districtSelect}
                districtCustom={districtCustom}
                onDistrictSelectChange={(value) => {
                  setDistrictSelect(value);
                  if (value !== OTHER_DISTRICT_VALUE) {
                    setDistrictCustom("");
                  }
                }}
                onDistrictCustomChange={setDistrictCustom}
                emptyLabel="All districts / सभी जिले"
              />
            </section>
          </Collapsible>

          <Collapsible
            title={EXTENDED_FIELDS.criminalHistory.en}
            hint={EXTENDED_FIELDS.criminalHistory.hi}
            count={historyCount}
          >
            <section className="grid gap-3 sm:grid-cols-2">
              <Select
                label={extLabel("crimeType")}
                value={filters.historyCrimeType}
                onChange={set("historyCrimeType")}
                options={[
                  { value: "all", label: "All / सभी" },
                  ...caseTypes.map((c) => ({ value: c.name, label: c.name })),
                ]}
              />
              <Input
                label={extLabel("year")}
                value={filters.historyYear}
                onChange={set("historyYear")}
                placeholder="2024"
              />
              <Input
                label={extLabel("sectionAct")}
                value={filters.sectionAct}
                onChange={set("sectionAct")}
                placeholder="379 IPC"
              />
              {!isIo && (
                <Select
                  label={extLabel("casePoliceStation")}
                  value={filters.historyCasePS}
                  onChange={set("historyCasePS")}
                  options={[
                    { value: "", label: "All / सभी" },
                    ...policeStations.map((s) => ({ value: s.id, label: s.name })),
                  ]}
                />
              )}
            </section>
          </Collapsible>

          <Collapsible title="Vehicle & physical" hint="वाहन व शारीरिक" count={vehicleCount}>
            <section className="grid gap-3 sm:grid-cols-2">
              <Input
                label={extLabel("vehicleNumber")}
                value={filters.vehicleNumber}
                onChange={set("vehicleNumber")}
                placeholder="JH01CT1105"
              />
              <Input
                label={extLabel("identificationMarks")}
                value={filters.identificationMarks}
                onChange={set("identificationMarks")}
                placeholder="mole, scar, tattoo"
              />
            </section>
          </Collapsible>

          <Collapsible
            title="Relatives, gang & bailers"
            hint="संबंधी, गुट व बेलर"
            count={associatesCount}
          >
            <section className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Associate Name / संबंधी-गुट नाम"
                value={filters.associateName}
                onChange={set("associateName")}
              />
              <Input
                label="Associate Mobile / संबंधी मोबाइल"
                value={filters.associateMobile}
                onChange={set("associateMobile")}
              />
              <Input
                label="Associate Aadhaar / संबंधी आधार"
                value={filters.associateAadhaar}
                onChange={set("associateAadhaar")}
              />
              <Input
                label="Bailer Name / बेलर नाम"
                value={filters.bailerName}
                onChange={set("bailerName")}
              />
            </section>
          </Collapsible>
        </form>
      </Drawer>
    </section>
  );
}
