"use client";

import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { IconPlus, IconTrash } from "@/components/ui/icons";
import { SectionTitle } from "@/components/ui/FieldLabel";
import { extLabel, EXTENDED_FIELDS } from "@/lib/criminal-extended-fields";
import { ConfessionDocumentUpload } from "@/components/criminals/ConfessionDocumentUpload";
import {
  emptyBailer,
  emptyGangMember,
  emptyHistory,
  emptyRelative,
  emptyVehicle,
  emptyPhysical,
  emptySocialMedia,
  emptyJailVisitor,
} from "@/lib/criminal-defaults";
import type { CriminalRecord } from "@/lib/criminal-mapper";
import { formatDateTimeDisplay, toDateInputValue } from "@/lib/date-utils";
import { useCaseTypes } from "@/lib/hooks/use-lookups";
import type {
  BailerInfo,
  JailVisitor,
  RelatedPerson,
  VerificationRecord,
} from "@/models/Criminal";

function ListHeader({
  titleEn,
  titleHi,
  onAdd,
}: {
  titleEn: string;
  titleHi: string;
  onAdd: () => void;
}) {
  return (
    <section className="flex items-center justify-between gap-2">
      <SectionTitle en={titleEn} hi={titleHi} />
      <IconButton label="Add row" variant="outline" onClick={onAdd}>
        <IconPlus />
      </IconButton>
    </section>
  );
}

export function CriminalExtendedForm({
  value,
  onChange,
  pid = "",
  policeStationOptions = [{ value: "", label: "Select police station" }],
  caseTypeOptions,
  isSuperAdmin = false,
  verificationHistory = [],
  onVerificationHistoryChange,
}: {
  value: Pick<
    CriminalRecord,
    | "criminalHistory"
    | "vehicles"
    | "physicalDescription"
    | "closeRelatives"
    | "gangMembers"
    | "bailers"
    | "socialMediaAccounts"
    | "jailVisitors"
    | "confessionDocument"
  >;
  onChange: (v: typeof value) => void;
  pid?: string;
  policeStationOptions?: { value: string; label: string }[];
  caseTypeOptions?: { value: string; label: string }[];
  isSuperAdmin?: boolean;
  verificationHistory?: VerificationRecord[];
  onVerificationHistoryChange?: (rows: VerificationRecord[]) => void;
}) {
  const set = (patch: Partial<typeof value>) => onChange({ ...value, ...patch });
  const { items: caseTypes } = useCaseTypes();
  const crimeTypeOptions = caseTypeOptions ?? [
    { value: "", label: "Select crime type / अपराध चुनें" },
    ...caseTypes.map((c) => ({ value: c.name, label: c.name })),
  ];

  return (
    <section className="space-y-8 border-t border-[var(--color-border)] pt-8">
      {/* Criminal History */}
      <section className="space-y-3">
        <ListHeader
          titleEn="Criminal History"
          titleHi="आपराधिक इतिहास"
          onAdd={() =>
            set({
              criminalHistory: [
                ...value.criminalHistory,
                { ...emptyHistory(), sNo: value.criminalHistory.length + 1 },
              ],
            })
          }
        />
        <p className="text-xs text-[var(--color-muted)]">
          Pick the thana where this case is registered. That thana will see the person, view only. The address thana keeps edit rights.
        </p>
        {value.criminalHistory.map((row, i) => (
          <article
            key={i}
            className="rounded-lg border border-[var(--color-border)] bg-slate-50 p-4"
          >
            <section className="mb-2 flex justify-between">
              <span className="text-xs font-medium text-slate-600">#{i + 1}</span>
              <IconButton
                label="Remove row"
                variant="ghost"
                onClick={() =>
                  set({
                    criminalHistory: value.criminalHistory.filter((_, j) => j !== i),
                  })
                }
              >
                <IconTrash />
              </IconButton>
            </section>
            <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Input
                label={extLabel("sNo")}
                type="number"
                value={row.sNo ?? ""}
                onChange={(e) => {
                  const next = [...value.criminalHistory];
                  next[i] = { ...row, sNo: Number(e.target.value) };
                  set({ criminalHistory: next });
                }}
              />
              <Input
                label={extLabel("year")}
                value={row.year ?? ""}
                placeholder="2024"
                onChange={(e) => {
                  const next = [...value.criminalHistory];
                  next[i] = { ...row, year: e.target.value };
                  set({ criminalHistory: next });
                }}
              />
              <Select
                label={extLabel("crimeType")}
                value={row.crimeType ?? ""}
                onChange={(e) => {
                  const next = [...value.criminalHistory];
                  next[i] = { ...row, crimeType: e.target.value };
                  set({ criminalHistory: next });
                }}
                options={crimeTypeOptions}
              />
              <Select
                label={extLabel("casePoliceStation")}
                value={row.casePoliceStationId ?? ""}
                onChange={(e) => {
                  const next = [...value.criminalHistory];
                  next[i] = { ...row, casePoliceStationId: e.target.value };
                  set({ criminalHistory: next });
                }}
                options={policeStationOptions}
              />
              <Input
                label={extLabel("firNo")}
                value={row.firNo ?? ""}
                placeholder="e.g. 84/2025"
                onChange={(e) => {
                  const next = [...value.criminalHistory];
                  next[i] = { ...row, firNo: e.target.value };
                  set({ criminalHistory: next });
                }}
              />
              <Input
                label={extLabel("firDate")}
                type="date"
                value={toDateInputValue(row.firDate)}
                onChange={(e) => {
                  const next = [...value.criminalHistory];
                  next[i] = { ...row, firDate: e.target.value };
                  set({ criminalHistory: next });
                }}
              />
              <Input
                label={extLabel("sectionAct")}
                value={row.sectionAct ?? ""}
                onChange={(e) => {
                  const next = [...value.criminalHistory];
                  next[i] = { ...row, sectionAct: e.target.value };
                  set({ criminalHistory: next });
                }}
              />
            </section>
          </article>
        ))}
      </section>

      {/* Vehicles */}
      <section className="space-y-3">
        <ListHeader
          titleEn="Vehicles"
          titleHi="वाहन विवरण"
          onAdd={() => set({ vehicles: [...value.vehicles, emptyVehicle()] })}
        />
        {value.vehicles.map((row, i) => (
          <article key={i} className="rounded-lg border border-[var(--color-border)] p-4">
            <section className="mb-2 flex justify-end">
              <IconButton
                label="Remove row"
                variant="ghost"
                onClick={() =>
                  set({ vehicles: value.vehicles.filter((_, j) => j !== i) })
                }
              >
                <IconTrash />
              </IconButton>
            </section>
            <section className="grid gap-3 sm:grid-cols-3">
              <Input
                label={extLabel("vehicleNumber")}
                value={row.vehicleNumber ?? ""}
                onChange={(e) => {
                  const next = [...value.vehicles];
                  next[i] = { ...row, vehicleNumber: e.target.value };
                  set({ vehicles: next });
                }}
              />
              <Input
                label={extLabel("vehicleOther")}
                value={row.otherDetails ?? ""}
                onChange={(e) => {
                  const next = [...value.vehicles];
                  next[i] = { ...row, otherDetails: e.target.value };
                  set({ vehicles: next });
                }}
              />
              <Input
                label={extLabel("vehicleRemarks")}
                value={row.remarks ?? ""}
                onChange={(e) => {
                  const next = [...value.vehicles];
                  next[i] = { ...row, remarks: e.target.value };
                  set({ vehicles: next });
                }}
              />
            </section>
          </article>
        ))}
      </section>

      {/* Physical */}
      <section className="space-y-3">
        <SectionTitle en="Physical Description" hi="शारीरिक विवरण" />
        <section className="grid gap-3 sm:grid-cols-2">
          {(
            [
              ["height", extLabel("height")],
              ["complexion", extLabel("complexion")],
              ["build", extLabel("build")],
            ] as const
          ).map(([key, label]) => (
            <Input
              key={key}
              label={label}
              value={value.physicalDescription[key] ?? ""}
              onChange={(e) =>
                set({
                  physicalDescription: {
                    ...value.physicalDescription,
                    [key]: e.target.value,
                  },
                })
              }
            />
          ))}
        </section>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">{extLabel("identificationMarks")}</span>
          <textarea
            rows={3}
            value={value.physicalDescription.identificationMarks ?? ""}
            onChange={(e) =>
              set({
                physicalDescription: {
                  ...value.physicalDescription,
                  identificationMarks: e.target.value,
                },
              })
            }
            className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm"
          />
        </label>
        <Input
          label={extLabel("deformity")}
          value={value.physicalDescription.deformity ?? ""}
          onChange={(e) =>
            set({
              physicalDescription: {
                ...value.physicalDescription,
                deformity: e.target.value,
              },
            })
          }
        />
      </section>

      {/* Close Relatives */}
      <RepeatablePeople
        titleEn="Close Relatives"
        titleHi="निकट संबंधी"
        rows={value.closeRelatives}
        onChange={(closeRelatives) => set({ closeRelatives })}
        factory={emptyRelative}
        showVehicle={false}
      />

      {/* Gang Members */}
      <RepeatablePeople
        titleEn="Gang / Group Members"
        titleHi="गुट के सदस्य"
        rows={value.gangMembers}
        onChange={(gangMembers) => set({ gangMembers })}
        factory={emptyGangMember}
        showVehicle
      />

      {/* Bailers */}
      <section className="space-y-3">
        <ListHeader
          titleEn="Bailers"
          titleHi="बेलर विवरण"
          onAdd={() => set({ bailers: [...value.bailers, emptyBailer()] })}
        />
        {value.bailers.map((row, i) => (
          <article key={i} className="rounded-lg border border-[var(--color-border)] p-4">
            <section className="mb-2 flex justify-end">
              <IconButton
                label="Remove row"
                variant="ghost"
                onClick={() => set({ bailers: value.bailers.filter((_, j) => j !== i) })}
              >
                <IconTrash />
              </IconButton>
            </section>
            <section className="grid gap-3 sm:grid-cols-2">
              <Input
                label="Name"
                value={row.name ?? ""}
                onChange={(e) => updateBailer(value, set, i, "name", e.target.value)}
              />
              <Input
                label="Father's Name"
                value={row.fatherName ?? ""}
                onChange={(e) =>
                  updateBailer(value, set, i, "fatherName", e.target.value)
                }
              />
              <Input
                label="Mobile"
                value={row.mobileNumber ?? ""}
                onChange={(e) =>
                  updateBailer(value, set, i, "mobileNumber", e.target.value)
                }
              />
              <Input
                label="Aadhaar"
                value={row.aadhaarNumber ?? ""}
                onChange={(e) =>
                  updateBailer(value, set, i, "aadhaarNumber", e.target.value)
                }
              />
              <label className="sm:col-span-2 flex flex-col gap-1">
                <span className="text-sm font-medium">{extLabel("propertyDetails")}</span>
                <textarea
                  rows={2}
                  value={row.propertyDetails ?? ""}
                  onChange={(e) =>
                    updateBailer(value, set, i, "propertyDetails", e.target.value)
                  }
                  className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm"
                />
              </label>
              <label className="sm:col-span-2 flex flex-col gap-1">
                <span className="text-sm font-medium">{extLabel("bailerFir")}</span>
                <textarea
                  rows={2}
                  value={row.firDetails ?? ""}
                  onChange={(e) =>
                    updateBailer(value, set, i, "firDetails", e.target.value)
                  }
                  className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm"
                />
              </label>
              <label className="sm:col-span-2 flex flex-col gap-1">
                <span className="text-sm font-medium">Address</span>
                <textarea
                  rows={2}
                  value={row.address ?? ""}
                  onChange={(e) => updateBailer(value, set, i, "address", e.target.value)}
                  className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm"
                />
              </label>
            </section>
          </article>
        ))}
      </section>

      {/* Social media accounts */}
      <section className="space-y-3">
        <ListHeader
          titleEn={EXTENDED_FIELDS.socialMedia.en}
          titleHi={EXTENDED_FIELDS.socialMedia.hi}
          onAdd={() =>
            set({
              socialMediaAccounts: [
                ...value.socialMediaAccounts,
                emptySocialMedia(),
              ],
            })
          }
        />
        {value.socialMediaAccounts.map((row, i) => (
          <article key={i} className="rounded-lg border border-[var(--color-border)] p-4">
            <section className="mb-2 flex justify-end">
              <IconButton
                label="Remove row"
                variant="ghost"
                onClick={() =>
                  set({
                    socialMediaAccounts: value.socialMediaAccounts.filter(
                      (_, j) => j !== i
                    ),
                  })
                }
              >
                <IconTrash />
              </IconButton>
            </section>
            <section className="grid gap-3 sm:grid-cols-2">
              <Input
                label={extLabel("socialPlatform")}
                value={row.platform ?? ""}
                placeholder="Facebook / Instagram / WhatsApp / X"
                onChange={(e) => {
                  const next = [...value.socialMediaAccounts];
                  next[i] = { ...row, platform: e.target.value };
                  set({ socialMediaAccounts: next });
                }}
              />
              <Input
                label={extLabel("socialIdDetails")}
                value={row.idDetails ?? ""}
                placeholder="Username / profile link / phone"
                onChange={(e) => {
                  const next = [...value.socialMediaAccounts];
                  next[i] = { ...row, idDetails: e.target.value };
                  set({ socialMediaAccounts: next });
                }}
              />
            </section>
          </article>
        ))}
      </section>

      {/* Jail visitors */}
      <section className="space-y-3">
        <ListHeader
          titleEn={EXTENDED_FIELDS.jailVisitors.en}
          titleHi={EXTENDED_FIELDS.jailVisitors.hi}
          onAdd={() =>
            set({
              jailVisitors: [...value.jailVisitors, emptyJailVisitor()],
            })
          }
        />
        {value.jailVisitors.map((row, i) => (
          <article key={i} className="rounded-lg border border-[var(--color-border)] p-4">
            <section className="mb-2 flex justify-between">
              <span className="text-xs font-medium text-slate-600">#{i + 1}</span>
              <IconButton
                label="Remove row"
                variant="ghost"
                onClick={() =>
                  set({
                    jailVisitors: value.jailVisitors.filter((_, j) => j !== i),
                  })
                }
              >
                <IconTrash />
              </IconButton>
            </section>
            <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <Input
                label="Name / नाम"
                value={row.name ?? ""}
                onChange={(e) => updateJailVisitor(value, set, i, "name", e.target.value)}
              />
              <Input
                label="Father's Name / पिता का नाम"
                value={row.fatherName ?? ""}
                onChange={(e) =>
                  updateJailVisitor(value, set, i, "fatherName", e.target.value)
                }
              />
              <Input
                label="Mobile / मो०नं०"
                value={row.mobileNumber ?? ""}
                onChange={(e) =>
                  updateJailVisitor(value, set, i, "mobileNumber", e.target.value)
                }
              />
              <Input
                label={extLabel("idProof")}
                value={row.idProof ?? ""}
                onChange={(e) =>
                  updateJailVisitor(value, set, i, "idProof", e.target.value)
                }
              />
              <Input
                label={extLabel("idNumber")}
                value={row.idNumber ?? ""}
                onChange={(e) =>
                  updateJailVisitor(value, set, i, "idNumber", e.target.value)
                }
              />
              <Input
                label={extLabel("visitorVehicle")}
                value={row.vehicle ?? ""}
                onChange={(e) =>
                  updateJailVisitor(value, set, i, "vehicle", e.target.value)
                }
              />
              <Input
                label={extLabel("reasonOfVisit")}
                value={row.reasonOfVisit ?? ""}
                onChange={(e) =>
                  updateJailVisitor(value, set, i, "reasonOfVisit", e.target.value)
                }
              />
              <Input
                label={extLabel("visitorRemarks")}
                value={row.remarks ?? ""}
                onChange={(e) =>
                  updateJailVisitor(value, set, i, "remarks", e.target.value)
                }
              />
              <label className="sm:col-span-2 lg:col-span-3 flex flex-col gap-1">
                <span className="text-sm font-medium">Address / पता</span>
                <textarea
                  rows={2}
                  value={row.address ?? ""}
                  onChange={(e) =>
                    updateJailVisitor(value, set, i, "address", e.target.value)
                  }
                  className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm"
                />
              </label>
            </section>
          </article>
        ))}
      </section>

      {/* Confession document */}
      <ConfessionDocumentUpload
        pid={pid}
        currentPath={value.confessionDocument}
        onUploaded={(path) => set({ confessionDocument: path })}
      />
      {isSuperAdmin && onVerificationHistoryChange ? (
        <section className="space-y-3">
          <ListHeader
            titleEn="Verification History (Superadmin)"
            titleHi="सत्यापन इतिहास"
            onAdd={() =>
              onVerificationHistoryChange([
                ...verificationHistory,
                {
                  verifiedAt: new Date().toISOString(),
                  officerName: "",
                },
              ])
            }
          />
          {verificationHistory.map((row, i) => (
            <article
              key={i}
              className="rounded-lg border border-[var(--color-border)] bg-slate-50 p-4"
            >
              <section className="mb-2 flex justify-between">
                <span className="text-xs font-medium text-slate-600">#{i + 1}</span>
                <IconButton
                  label="Remove row"
                  variant="ghost"
                  onClick={() =>
                    onVerificationHistoryChange(
                      verificationHistory.filter((_, j) => j !== i)
                    )
                  }
                >
                  <IconTrash />
                </IconButton>
              </section>
              <section className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Verified at (ISO datetime)"
                  type="datetime-local"
                  value={row.verifiedAt?.slice(0, 16) ?? ""}
                  onChange={(e) => {
                    const next = [...verificationHistory];
                    next[i] = {
                      ...row,
                      verifiedAt: e.target.value
                        ? new Date(e.target.value).toISOString()
                        : "",
                    };
                    onVerificationHistoryChange(next);
                  }}
                />
                <Input
                  label={extLabel("verifyingOfficer")}
                  value={row.officerName ?? ""}
                  onChange={(e) => {
                    const next = [...verificationHistory];
                    next[i] = { ...row, officerName: e.target.value };
                    onVerificationHistoryChange(next);
                  }}
                />
              </section>
              {row.verifiedAt ? (
                <p className="mt-2 text-xs text-[var(--color-muted)]">
                  {formatDateTimeDisplay(row.verifiedAt)}
                </p>
              ) : null}
            </article>
          ))}
          <p className="text-xs text-[var(--color-muted)]">
            PS admins record verification via the Verify button; only superadmin can edit history here.
          </p>
        </section>
      ) : (
        <p className="text-sm text-[var(--color-muted)]">
          Physical verification is recorded with the Verify button on the criminal detail page.
          Officer name and timestamp are captured automatically.
        </p>
      )}
    </section>
  );
}

function updateBailer(
  value: Parameters<typeof CriminalExtendedForm>[0]["value"],
  set: (v: typeof value) => void,
  i: number,
  field: keyof BailerInfo,
  val: string
) {
  const next = [...value.bailers];
  next[i] = { ...next[i], [field]: val };
  set({ ...value, bailers: next });
}

function RepeatablePeople({
  titleEn,
  titleHi,
  rows,
  onChange,
  factory,
  showVehicle,
}: {
  titleEn: string;
  titleHi: string;
  rows: RelatedPerson[];
  onChange: (rows: RelatedPerson[]) => void;
  factory: () => RelatedPerson;
  showVehicle: boolean;
}) {
  return (
    <section className="space-y-3">
      <ListHeader
        titleEn={titleEn}
        titleHi={titleHi}
        onAdd={() => onChange([...rows, factory()])}
      />
      {rows.map((row, i) => (
        <article key={i} className="rounded-lg border border-[var(--color-border)] p-4">
          <section className="mb-2 flex justify-end">
            <IconButton
              label="Remove row"
              variant="ghost"
              onClick={() => onChange(rows.filter((_, j) => j !== i))}
            >
              <IconTrash />
            </IconButton>
          </section>
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Input
              label={extLabel("relation")}
              value={row.relation ?? ""}
              onChange={(e) => {
                const next = [...rows];
                next[i] = { ...row, relation: e.target.value };
                onChange(next);
              }}
            />
            <Input
              label="Name"
              value={row.name ?? ""}
              onChange={(e) => {
                const next = [...rows];
                next[i] = { ...row, name: e.target.value };
                onChange(next);
              }}
            />
            <Input
              label="Mobile"
              value={row.mobileNumber ?? ""}
              onChange={(e) => {
                const next = [...rows];
                next[i] = { ...row, mobileNumber: e.target.value };
                onChange(next);
              }}
            />
            <Input
              label="Aadhaar"
              value={row.aadhaarNumber ?? ""}
              onChange={(e) => {
                const next = [...rows];
                next[i] = { ...row, aadhaarNumber: e.target.value };
                onChange(next);
              }}
            />
            {showVehicle && (
              <Input
                label="Vehicle / Two-wheeler"
                value={row.vehicle ?? ""}
                onChange={(e) => {
                  const next = [...rows];
                  next[i] = { ...row, vehicle: e.target.value };
                  onChange(next);
                }}
              />
            )}
            <label className="sm:col-span-2 lg:col-span-3 flex flex-col gap-1">
              <span className="text-sm font-medium">Address</span>
              <textarea
                rows={2}
                value={row.address ?? ""}
                onChange={(e) => {
                  const next = [...rows];
                  next[i] = { ...row, address: e.target.value };
                  onChange(next);
                }}
                className="rounded-lg border border-[var(--color-border)] px-3 py-2 text-sm"
              />
            </label>
          </section>
        </article>
      ))}
    </section>
  );
}

export function initialExtended(
  initial?: Partial<CriminalRecord>
): Parameters<typeof CriminalExtendedForm>[0]["value"] {
  return {
    criminalHistory: initial?.criminalHistory ?? [],
    vehicles: initial?.vehicles ?? [],
    physicalDescription: initial?.physicalDescription ?? emptyPhysical(),
    closeRelatives: initial?.closeRelatives ?? [],
    gangMembers: initial?.gangMembers ?? [],
    bailers: initial?.bailers ?? [],
    socialMediaAccounts: initial?.socialMediaAccounts ?? [],
    jailVisitors: initial?.jailVisitors ?? [],
    confessionDocument: initial?.confessionDocument ?? "",
  };
}

function updateJailVisitor(
  value: Parameters<typeof CriminalExtendedForm>[0]["value"],
  set: (patch: Partial<Parameters<typeof CriminalExtendedForm>[0]["value"]>) => void,
  index: number,
  key: keyof JailVisitor,
  val: string
) {
  const next = [...value.jailVisitors];
  next[index] = { ...next[index], [key]: val };
  set({ jailVisitors: next });
}
