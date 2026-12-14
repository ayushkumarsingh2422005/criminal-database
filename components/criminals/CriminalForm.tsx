"use client";

import { FormEvent, useState } from "react";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { FieldLabel, SectionTitle } from "@/components/ui/FieldLabel";
import { CRIMINAL_FIELDS, PHOTO_KEYS, fieldLabel } from "@/lib/criminal-fields";
import { resolveDistrictForSave, splitDistrictForForm } from "@/lib/jharkhand-districts";
import {
  DEFAULT_STATE,
  normalizeStateValue,
  stateSelectOptions,
} from "@/lib/indian-states";
import { toDateInputValue } from "@/lib/date-utils";
import { usePoliceStations } from "@/lib/hooks/use-lookups";
import { useInvestigationOfficers } from "@/lib/hooks/use-investigation-officers";
import { useAppSession } from "@/components/session/SessionProvider";
import type { CriminalRecord } from "@/lib/criminal-mapper";
import {
  criminalStatusSelectOptions,
  normalizeCriminalStatus,
} from "@/lib/criminal-status";
import { useVerificationSettings } from "@/lib/hooks/use-verification-settings";
import { verificationIntervalLabel } from "@/lib/verification-intervals";
import {
  isDagi,
  normalizeRecordType,
  recordStorageKey,
  type RecordType,
} from "@/lib/record-type";
import { PhotoUpload } from "./PhotoUpload";
import { DistrictField } from "./DistrictField";
import { Alert } from "@/components/ui/feedback";
import {
  CriminalExtendedForm,
  initialExtended,
} from "./CriminalExtendedForm";

export function CriminalForm({
  initial,
  onSubmit,
  onCancel,
}: {
  initial?: Partial<CriminalRecord>;
  onSubmit: (data: Record<string, unknown>) => Promise<void>;
  onCancel: () => void;
}) {
  const session = useAppSession();
  const isSuperAdmin = session.role === "superadmin";
  const scopedPsId = session.policeStationId ?? "";
  const isScopedAdmin = session.role === "admin" && !!scopedPsId;
  const [verificationHistory, setVerificationHistory] = useState(
    initial?.verificationHistory ?? []
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [recordType, setRecordType] = useState<RecordType>(
    normalizeRecordType(initial?.recordType)
  );
  const [pid, setPid] = useState(initial?.pid ?? "");
  const [dagiNumber, setDagiNumber] = useState(initial?.dagiNumber ?? "");
  // Empty = follow the default interval from Verification Settings.
  const [verificationIntervalDays, setVerificationIntervalDays] = useState(
    initial?.verificationIntervalDays ? String(initial.verificationIntervalDays) : ""
  );
  const { intervals: allowedIntervals, defaultDays } = useVerificationSettings();
  const [photos, setPhotos] = useState(initial?.photos ?? {});
  const [aadhaarVerified, setAadhaarVerified] = useState(initial?.aadhaarVerified ?? false);
  const stateOptions = stateSelectOptions();
  const permanentDistrictInit = splitDistrictForForm(initial?.permanentAddress?.district);
  const [permanent, setPermanent] = useState({
    line: initial?.permanentAddress?.line ?? "",
    policeStationId:
      initial?.permanentAddress?.policeStationId ?? (isScopedAdmin ? scopedPsId : ""),
    district: permanentDistrictInit.districtSelect,
    districtCustom: permanentDistrictInit.districtCustom,
    state: normalizeStateValue(initial?.permanentAddress?.state) || DEFAULT_STATE,
  });
  const presentDistrictInit = splitDistrictForForm(initial?.presentAddress?.district);
  const [present, setPresent] = useState({
    line: initial?.presentAddress?.line ?? "",
    policeStationId:
      initial?.presentAddress?.policeStationId ?? (isScopedAdmin ? scopedPsId : ""),
    district: presentDistrictInit.districtSelect,
    districtCustom: presentDistrictInit.districtCustom,
    state: normalizeStateValue(initial?.presentAddress?.state) || DEFAULT_STATE,
  });
  const [assignedIoId, setAssignedIoId] = useState(initial?.assignedIoId ?? "");
  const [criminalStatus, setCriminalStatus] = useState(
    normalizeCriminalStatus(initial?.criminalStatus)
  );
  const [extended, setExtended] = useState(() => initialExtended(initial));
  const { items: policeStations, loading: psLoading } = usePoliceStations();
  const { items: allPoliceStations } = usePoliceStations({ all: true });
  const ioPsId = isScopedAdmin ? scopedPsId : permanent.policeStationId;
  const { items: investigationOfficers, loading: ioLoading } =
    useInvestigationOfficers(ioPsId);

  // Admin's list, plus this record's current value if the admin has since removed it.
  const currentInterval = initial?.verificationIntervalDays;
  const intervalDays =
    currentInterval && !allowedIntervals.includes(currentInterval)
      ? [...allowedIntervals, currentInterval].sort((a, b) => a - b)
      : allowedIntervals;
  const intervalOptions = [
    { value: "", label: `Default — ${verificationIntervalLabel(defaultDays)}` },
    ...intervalDays.map((d) => ({ value: String(d), label: verificationIntervalLabel(d) })),
  ];

  const psOptions = [
    { value: "", label: "Select police station / पुलिस स्टेशन चुनें" },
    ...policeStations.map((s) => ({ value: s.id, label: s.name })),
  ];

  const allPsOptions = [
    { value: "", label: "Select police station / पुलिस स्टेशन चुनें" },
    ...allPoliceStations.map((s) => ({ value: s.id, label: s.name })),
  ];

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const fd = new FormData(e.currentTarget);

    try {
      await onSubmit({
        recordType,
        pid,
        dagiNumber: recordType === "dagi" ? dagiNumber : undefined,
        verificationIntervalDays: verificationIntervalDays ? Number(verificationIntervalDays) : null,
        name: fd.get("name"),
        nameAliases: fd.get("nameAliases"),
        dateOfBirth: fd.get("dateOfBirth"),
        aadhaarNumber: fd.get("aadhaarNumber"),
        aadhaarVerified,
        fatherName: fd.get("fatherName"),
        fatherNameAliases: fd.get("fatherNameAliases"),
        mobileNumber: fd.get("mobileNumber"),
        permanentAddress: {
          line: permanent.line,
          policeStationId: permanent.policeStationId,
          district: resolveDistrictForSave(permanent.district, permanent.districtCustom),
          state: permanent.state,
        },
        presentAddress: {
          line: present.line,
          policeStationId: present.policeStationId,
          district: resolveDistrictForSave(present.district, present.districtCustom),
          state: present.state,
        },
        livelihoodMeans: fd.get("livelihoodMeans"),
        livelihoodVerification: fd.get("livelihoodVerification"),
        remark: fd.get("remark"),
        photos,
        assignedIoId: assignedIoId || undefined,
        criminalStatus,
        ...extended,
        ...(isSuperAdmin ? { verificationHistory } : {}),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setLoading(false);
    }
  }

  const storageId = recordStorageKey({ pid });
  const alsoDagi = isDagi(recordType);
  const saveLabel = initial?.id ? "Update Criminal" : "Add Criminal";
  const saveLabelHi = initial?.id ? "अपडेट करें" : "जोड़ें";

  return (
    <form onSubmit={handleSubmit} className="relative -mb-6 pb-24">
      {error && (
        <Alert tone="error" className="mb-6">{error}</Alert>
      )}

      <section className="space-y-6 pr-1">

      <section className="space-y-3">
        <Input
          label={fieldLabel("pid")}
          name="pid"
          value={pid}
          onChange={(e) => setPid(e.target.value)}
          required
          placeholder="e.g., 269517"
        />
      </section>

      <section className="space-y-3">
        <SectionTitle en="Personal Details" hi="व्यक्तिगत विवरण" />
        <section className="grid gap-4 sm:grid-cols-2">
          <Input
            label={`${CRIMINAL_FIELDS.name.en} (${CRIMINAL_FIELDS.name.hi})`}
            name="name"
            defaultValue={initial?.name ?? ""}
            required
          />
          <Input
            label={`${CRIMINAL_FIELDS.nameAliases.en} (${CRIMINAL_FIELDS.nameAliases.hi})`}
            name="nameAliases"
            defaultValue={initial?.nameAliases ?? ""}
            placeholder="उर्फ / aliases"
          />
          <Input
            label={`${CRIMINAL_FIELDS.dateOfBirth.en} (${CRIMINAL_FIELDS.dateOfBirth.hi})`}
            name="dateOfBirth"
            type="date"
            defaultValue={toDateInputValue(initial?.dateOfBirth)}
          />
          <Input
            label={`${CRIMINAL_FIELDS.aadhaarNumber.en} (${CRIMINAL_FIELDS.aadhaarNumber.hi})`}
            name="aadhaarNumber"
            defaultValue={initial?.aadhaarNumber ?? ""}
          />
          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input
              type="checkbox"
              checked={aadhaarVerified}
              onChange={(e) => setAadhaarVerified(e.target.checked)}
            />
            <FieldLabel
              en={CRIMINAL_FIELDS.aadhaarVerified.en}
              hi={CRIMINAL_FIELDS.aadhaarVerified.hi}
            />
          </label>
          <Input
            label={`${CRIMINAL_FIELDS.fatherName.en} (${CRIMINAL_FIELDS.fatherName.hi})`}
            name="fatherName"
            defaultValue={initial?.fatherName ?? ""}
          />
          <Input
            label={`${CRIMINAL_FIELDS.fatherNameAliases.en} (${CRIMINAL_FIELDS.fatherNameAliases.hi})`}
            name="fatherNameAliases"
            defaultValue={initial?.fatherNameAliases ?? ""}
          />
          <Input
            label={`${CRIMINAL_FIELDS.mobileNumber.en} (${CRIMINAL_FIELDS.mobileNumber.hi})`}
            name="mobileNumber"
            defaultValue={initial?.mobileNumber ?? ""}
          />
          <Select
            label={fieldLabel("criminalStatus")}
            name="criminalStatus"
            value={criminalStatus}
            onChange={(e) => setCriminalStatus(normalizeCriminalStatus(e.target.value))}
            options={criminalStatusSelectOptions().filter((o) => o.value !== "all")}
          />
          <Select
            label={`${CRIMINAL_FIELDS.verificationIntervalDays.en} / ${CRIMINAL_FIELDS.verificationIntervalDays.hi}`}
            name="verificationIntervalDays"
            value={verificationIntervalDays}
            onChange={(e) => setVerificationIntervalDays(e.target.value)}
            options={intervalOptions}
          />
        </section>
      </section>

      <section className="space-y-3">
        <SectionTitle en="Dagi (if applicable)" hi="दागी (लागू हो तो)" />
        <label className="flex items-start gap-3 rounded-lg border border-[var(--color-border)] bg-amber-50/60 px-3 py-3 text-sm">
          <input
            type="checkbox"
            className="mt-0.5 h-4 w-4"
            checked={alsoDagi}
            onChange={(e) =>
              setRecordType(e.target.checked ? "dagi" : "criminal")
            }
          />
          <span>
            <span className="font-semibold text-slate-900">
              Is also a Dagi / यह दागी भी है
            </span>
          </span>
        </label>

        {alsoDagi ? (
          <section className="grid gap-4 rounded-lg border border-amber-200 bg-amber-50/40 p-4 sm:grid-cols-2">
            <Input
              label={`${CRIMINAL_FIELDS.dagiNumber.en} / दागी संख्या`}
              name="dagiNumber"
              value={dagiNumber}
              onChange={(e) => setDagiNumber(e.target.value)}
              required
              placeholder="e.g., DGI-001"
            />
          </section>
        ) : null}
      </section>

      <section className="space-y-3">
        <SectionTitle
          en={CRIMINAL_FIELDS.permanentAddress.en}
          hi={CRIMINAL_FIELDS.permanentAddress.hi}
        />
        <textarea
          name="permanentLine"
          rows={2}
          value={permanent.line}
          onChange={(e) =>
            setPermanent((p) => ({ ...p, line: e.target.value }))
          }
          className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm"
          placeholder="Full address"
        />
        <section className="grid gap-4 sm:grid-cols-2">
          {isScopedAdmin ? (
            <section className="flex flex-col gap-1 sm:col-span-2">
              <FieldLabel
                en={CRIMINAL_FIELDS.addressPoliceStation.en}
                hi={CRIMINAL_FIELDS.addressPoliceStation.hi}
              />
              <p className="rounded-lg border border-[var(--color-border)] bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800">
                {session.policeStationName ?? "Your allotted PS"}
              </p>
              <p className="text-xs text-[var(--color-muted)]">
                Your thana manages this person. Each case is shown at the case police station you select; that thana can view the record only.
              </p>
            </section>
          ) : (
            <Select
              label={fieldLabel("addressPoliceStation")}
              name="permanentPoliceStationId"
              value={permanent.policeStationId}
              onChange={(e) =>
                setPermanent((p) => ({ ...p, policeStationId: e.target.value }))
              }
              options={psOptions}
            />
          )}
          <DistrictField
            label={fieldLabel("district")}
            name="permanentDistrict"
            districtSelect={permanent.district}
            districtCustom={permanent.districtCustom}
            onDistrictSelectChange={(value) =>
              setPermanent((p) => ({ ...p, district: value }))
            }
            onDistrictCustomChange={(value) =>
              setPermanent((p) => ({ ...p, districtCustom: value }))
            }
          />
          <Select
            label={fieldLabel("state")}
            name="permanentState"
            value={permanent.state}
            onChange={(e) =>
              setPermanent((p) => ({ ...p, state: e.target.value }))
            }
            options={stateOptions}
          />
          <Select
            label={fieldLabel("assignedIo")}
            value={assignedIoId}
            onChange={(e) => setAssignedIoId(e.target.value)}
            disabled={!ioPsId || ioLoading}
            options={[
              {
                value: "",
                label: ioPsId
                  ? "No IO assigned / कोई जांच अधिकारी नहीं"
                  : "Select address PS first / पहले पता थाना चुनें",
              },
              ...investigationOfficers.map((io) => ({
                value: io.id,
                label: `${io.name} (${io.email})`,
              })),
            ]}
          />
        </section>
      </section>

      <section className="space-y-3">
        <section className="flex flex-wrap items-center justify-between gap-2">
          <SectionTitle
            en={CRIMINAL_FIELDS.presentAddress.en}
            hi={CRIMINAL_FIELDS.presentAddress.hi}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setPresent({
                ...permanent,
                policeStationId: isScopedAdmin
                  ? scopedPsId
                  : permanent.policeStationId,
              })
            }
          >
            Same as permanent address / स्थायी पते जैसा
          </Button>
        </section>
        <textarea
          name="presentLine"
          rows={2}
          value={present.line}
          onChange={(e) => setPresent((p) => ({ ...p, line: e.target.value }))}
          className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm"
        />
        <section className="grid gap-4 sm:grid-cols-2">
          {!isScopedAdmin && (
            <Select
              label={fieldLabel("addressPoliceStation")}
              name="presentPoliceStationId"
              value={present.policeStationId}
              onChange={(e) =>
                setPresent((p) => ({ ...p, policeStationId: e.target.value }))
              }
              options={psOptions}
            />
          )}
          <DistrictField
            label={fieldLabel("district")}
            name="presentDistrict"
            districtSelect={present.district}
            districtCustom={present.districtCustom}
            onDistrictSelectChange={(value) =>
              setPresent((p) => ({ ...p, district: value }))
            }
            onDistrictCustomChange={(value) =>
              setPresent((p) => ({ ...p, districtCustom: value }))
            }
          />
          <Select
            label={fieldLabel("state")}
            name="presentState"
            value={present.state}
            onChange={(e) =>
              setPresent((p) => ({ ...p, state: e.target.value }))
            }
            options={stateOptions}
          />
        </section>
      </section>

      <section className="grid gap-4">
        <label className="flex flex-col gap-1">
          <FieldLabel
            en={CRIMINAL_FIELDS.livelihoodMeans.en}
            hi={CRIMINAL_FIELDS.livelihoodMeans.hi}
          />
          <textarea
            name="livelihoodMeans"
            rows={2}
            defaultValue={initial?.livelihoodMeans ?? ""}
            className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm"
          />
        </label>
        <label className="flex flex-col gap-1">
          <FieldLabel
            en={CRIMINAL_FIELDS.livelihoodVerification.en}
            hi={CRIMINAL_FIELDS.livelihoodVerification.hi}
          />
          <textarea
            name="livelihoodVerification"
            rows={2}
            defaultValue={initial?.livelihoodVerification ?? ""}
            className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm"
          />
        </label>
        <label className="flex flex-col gap-1">
          <FieldLabel
            en={`${CRIMINAL_FIELDS.remark.en} (optional)`}
            hi={CRIMINAL_FIELDS.remark.hi}
          />
          <textarea
            name="remark"
            rows={3}
            defaultValue={initial?.remark ?? ""}
            placeholder="Anything others should know when they open this record"
            className="w-full rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm"
          />
        </label>
      </section>

      <section className="space-y-3">
        <SectionTitle en={CRIMINAL_FIELDS.photos.en} hi={CRIMINAL_FIELDS.photos.hi} />
        <p className="text-xs text-[var(--color-muted)]">
          Images are saved to{" "}
          <code className="rounded bg-slate-100 px-1">public/criminals/{"{PID}"}/</code>
          . Enter the PID above first.
        </p>
        <section className="grid gap-3 sm:grid-cols-2">
          {PHOTO_KEYS.map((key) => (
            <PhotoUpload
              key={key}
              pid={storageId}
              photoKey={key}
              currentPath={photos[key]}
              onUploaded={(path) => setPhotos((p) => ({ ...p, [key]: path }))}
            />
          ))}
        </section>
      </section>

      <CriminalExtendedForm
        value={extended}
        onChange={setExtended}
        pid={storageId}
        policeStationOptions={allPsOptions}
        isSuperAdmin={isSuperAdmin}
        verificationHistory={verificationHistory}
        onVerificationHistoryChange={setVerificationHistory}
      />
      </section>

      <footer className="sticky bottom-0 -mx-6 mt-6 border-t border-[var(--color-border)] bg-white/95 px-6 py-4 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur-sm">
        <section className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-[var(--color-muted)]">
            {saveLabel} / {saveLabelHi} — scroll any section, save stays here
          </p>
          <section className="flex gap-2">
            <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : saveLabel}
            </Button>
          </section>
        </section>
      </footer>
    </form>
  );
}
