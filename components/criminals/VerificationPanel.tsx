"use client";

import { SectionTitle } from "@/components/ui/FieldLabel";
import { VerificationStatusBadge } from "@/components/criminals/VerificationStatusBadge";
import { VerifyCriminalButton } from "@/components/criminals/VerifyCriminalButton";
import { formatDateTimeDisplay } from "@/lib/date-utils";
import type { CriminalRecord } from "@/lib/criminal-mapper";

export function VerificationPanel({
  criminal,
  showVerifyButton = true,
  onVerified,
}: {
  criminal: CriminalRecord;
  showVerifyButton?: boolean;
  onVerified?: (record: CriminalRecord) => void;
}) {
  const history = criminal.verificationHistory ?? [];

  return (
    <section className="space-y-4">
      <section className="flex flex-wrap items-center justify-between gap-3">
        <SectionTitle en="Physical Verification" hi="भौतिक सत्यापन" />
        {criminal.verificationStatus ? (
          <VerificationStatusBadge status={criminal.verificationStatus} />
        ) : null}
      </section>

      <section className="grid gap-2 rounded-lg border border-[var(--color-border)] bg-slate-50 p-4 text-sm">
        <p>
          <span className="font-medium text-slate-700">Frequency / अंतराल: </span>
          Every {criminal.verificationFrequencyDays ?? 30} days
        </p>
        <p>
          <span className="font-medium text-slate-700">Last verified / अंतिम सत्यापन: </span>
          {criminal.lastVerifiedAt
            ? formatDateTimeDisplay(criminal.lastVerifiedAt)
            : "—"}
        </p>
        {criminal.nextVerificationDue ? (
          <p>
            <span className="font-medium text-slate-700">Next due / अगली तिथि: </span>
            {formatDateTimeDisplay(criminal.nextVerificationDue)}
          </p>
        ) : null}
      </section>

      {showVerifyButton ? (
        <VerifyCriminalButton criminalId={criminal.id} onVerified={onVerified} />
      ) : null}

      <section className="space-y-2">
        <h4 className="text-sm font-semibold text-slate-800">
          Verification history / सत्यापन इतिहास
        </h4>
        {history.length === 0 ? (
          <p className="text-sm text-[var(--color-muted)]">No verification records yet.</p>
        ) : (
          <ul className="divide-y divide-[var(--color-border)] rounded-lg border border-[var(--color-border)]">
            {history.map((row, i) => (
              <li key={`${row.verifiedAt}-${i}`} className="px-4 py-3 text-sm">
                <p className="font-medium text-slate-900">
                  {formatDateTimeDisplay(row.verifiedAt)}
                </p>
                <p className="text-[var(--color-muted)]">
                  Officer / अधिकारी: {row.officerName}
                </p>
                {row.remark ? (
                  <p className="mt-1 text-[var(--color-muted)]">
                    Remark / टिप्पणी: {row.remark}
                  </p>
                ) : null}
                {row.location ? (
                  <p className="mt-1 text-[var(--color-muted)]">
                    Location / स्थान: {row.location.latitude.toFixed(6)},{" "}
                    {row.location.longitude.toFixed(6)}
                    {row.location.accuracyMeters != null
                      ? ` (±${Math.round(row.location.accuracyMeters)} m)`
                      : ""}
                    {" · "}
                    <a
                      href={`https://www.google.com/maps?q=${row.location.latitude},${row.location.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[var(--color-primary)] hover:underline"
                    >
                      Open in Maps
                    </a>
                    {row.location.capturedAt
                      ? ` · Captured ${formatDateTimeDisplay(row.location.capturedAt)}`
                      : ""}
                    {row.location.mocked ? (
                      <span className="ml-2 rounded bg-red-50 px-1.5 py-0.5 text-xs font-semibold text-red-700">
                        Mock location
                      </span>
                    ) : null}
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-[var(--color-muted)]">
                    No location recorded
                  </p>
                )}
                {row.photo ? (
                  <a href={row.photo} target="_blank" rel="noopener noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={row.photo}
                      alt="Verification photo"
                      className="mt-2 h-24 w-24 rounded-lg border border-[var(--color-border)] object-cover"
                    />
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}
