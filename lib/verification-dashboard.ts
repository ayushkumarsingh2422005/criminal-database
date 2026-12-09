import "server-only";

import { ObjectId, type Document } from "mongodb";
import type { SessionPayload } from "@/lib/types";
import { buildSessionCriminalScopeFilter } from "@/lib/admin-scope";
import { getCriminalCollection } from "@/models/Criminal";
import { PoliceStationModel } from "@/models/PoliceStation";
import { getVerificationFrequencyDays } from "@/lib/verification";
import {
  getNextVerificationDue,
  getVerificationStatus,
  type VerificationStatus,
} from "@/lib/verification-shared";
import {
  DAGI_VERIFICATION_INTERVALS,
  dagiVerificationIntervalLabel,
  isDagi,
  normalizeDagiVerificationFrequencyDays,
} from "@/lib/record-type";
import type {
  DagiPeriodSummary,
  VerificationDashboard,
  VerificationDashboardRow,
  VerificationStatusCounts,
} from "@/lib/verification-dashboard-types";

export type {
  DagiPeriodSummary,
  VerificationDashboard,
  VerificationDashboardRow,
  VerificationStatusCounts,
} from "@/lib/verification-dashboard-types";

const VERIFICATION_STATUSES = [
  "overdue",
  "due_soon",
  "current",
  "never",
] as const satisfies readonly VerificationStatus[];

type AggDoc = {
  _id: ObjectId;
  name?: string;
  pid?: string;
  dagiNumber?: string;
  recordType?: string;
  dagiVerificationFrequencyDays?: number;
  lastVerifiedAt?: unknown;
  dagiLastVerifiedAt?: unknown;
  policeStationId?: ObjectId;
};

function emptyCounts(): VerificationStatusCounts {
  return { total: 0, overdue: 0, due_soon: 0, current: 0, never: 0 };
}

function addCount(counts: VerificationStatusCounts, status: VerificationStatus) {
  counts.total += 1;
  counts[status] += 1;
}

function asIso(value: unknown): string | undefined {
  if (value == null || value === "") return undefined;
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }
  const parsed = new Date(String(value));
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString();
}

function statusFromLast(
  lastVerifiedAt: string | undefined,
  frequencyDays: number
): VerificationStatus {
  if (!lastVerifiedAt) return "never";
  return getVerificationStatus(
    [{ verifiedAt: lastVerifiedAt, officerName: "—" }],
    frequencyDays
  );
}

function isStatus(value: string | null): value is VerificationStatus {
  return VERIFICATION_STATUSES.includes(value as VerificationStatus);
}

export async function getVerificationDashboard(
  session: SessionPayload,
  query: {
    track?: string | null;
    status?: string | null;
    period?: string | null;
    page?: number;
    limit?: number;
  }
): Promise<VerificationDashboard> {
  const criminalFrequencyDays = await getVerificationFrequencyDays();
  const scope = await buildSessionCriminalScopeFilter(session);
  const col = await getCriminalCollection();
  const docs = await col
    .aggregate<AggDoc>([
      { $match: scope as Document },
      {
        $project: {
          name: 1,
          pid: 1,
          dagiNumber: 1,
          recordType: 1,
          dagiVerificationFrequencyDays: 1,
          lastVerifiedAt: { $max: "$verificationHistory.verifiedAt" },
          dagiLastVerifiedAt: { $max: "$dagiVerificationHistory.verifiedAt" },
          policeStationId: {
            $ifNull: [
              "$permanentAddress.policeStationId",
              "$presentAddress.policeStationId",
            ],
          },
        },
      },
    ])
    .toArray();

  const criminal = emptyCounts();
  const dagiByDays = new Map<number, VerificationStatusCounts>(
    DAGI_VERIFICATION_INTERVALS.map((interval) => [interval.value, emptyCounts()])
  );

  type Classified = {
    id: string;
    name: string;
    pid: string;
    dagiNumber?: string;
    recordType: "criminal" | "dagi";
    policeStationId?: string;
    criminalStatus: VerificationStatus;
    criminalLast?: string;
    dagiStatus?: VerificationStatus;
    dagiLast?: string;
    dagiDays?: number;
  };

  const classified: Classified[] = docs.map((doc) => {
    const recordType = isDagi(doc.recordType) ? "dagi" : "criminal";
    const criminalLast = asIso(doc.lastVerifiedAt);
    const criminalStatus = statusFromLast(criminalLast, criminalFrequencyDays);
    addCount(criminal, criminalStatus);

    let dagiStatus: VerificationStatus | undefined;
    let dagiLast: string | undefined;
    let dagiDays: number | undefined;
    if (recordType === "dagi") {
      dagiDays = normalizeDagiVerificationFrequencyDays(
        doc.dagiVerificationFrequencyDays
      );
      dagiLast = asIso(doc.dagiLastVerifiedAt);
      dagiStatus = statusFromLast(dagiLast, dagiDays);
      const bucket = dagiByDays.get(dagiDays);
      if (bucket) addCount(bucket, dagiStatus);
    }

    return {
      id: doc._id.toString(),
      name: doc.name?.trim() || "—",
      pid: doc.pid?.trim() || "—",
      ...(doc.dagiNumber?.trim() ? { dagiNumber: doc.dagiNumber.trim() } : {}),
      recordType,
      ...(doc.policeStationId
        ? { policeStationId: doc.policeStationId.toString() }
        : {}),
      criminalStatus,
      criminalLast,
      dagiStatus,
      dagiLast,
      dagiDays,
    };
  });

  const track =
    query.track === "criminal" || query.track === "dagi" ? query.track : null;
  const status = query.status && isStatus(query.status) ? query.status : null;
  const periodDays = Number(query.period);
  const validPeriod = DAGI_VERIFICATION_INTERVALS.some((i) => i.value === periodDays)
    ? periodDays
    : null;

  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(50, Math.max(1, query.limit ?? 15));

  let matched: Classified[] = [];
  if (track === "criminal" && status) {
    matched = classified.filter((row) => row.criminalStatus === status);
  } else if (track === "dagi" && status && validPeriod) {
    matched = classified.filter(
      (row) => row.recordType === "dagi" && row.dagiDays === validPeriod && row.dagiStatus === status
    );
  }

  matched.sort((a, b) => {
    const aLast = track === "dagi" ? a.dagiLast : a.criminalLast;
    const bLast = track === "dagi" ? b.dagiLast : b.criminalLast;
    const aTime = aLast ? new Date(aLast).getTime() : 0;
    const bTime = bLast ? new Date(bLast).getTime() : 0;
    if (aTime !== bTime) return aTime - bTime;
    return a.name.localeCompare(b.name);
  });

  const total = matched.length;
  const start = (page - 1) * limit;
  const pageRows = matched.slice(start, start + limit);

  const thanaIds = pageRows
    .map((row) => row.policeStationId)
    .filter((id): id is string => !!id && ObjectId.isValid(id))
    .map((id) => new ObjectId(id));
  const thanaNames = await PoliceStationModel.findNameMapByIds(thanaIds);

  const items: VerificationDashboardRow[] = pageRows.map((row) => {
    const useDagi = track === "dagi";
    const frequencyDays = useDagi ? row.dagiDays ?? criminalFrequencyDays : criminalFrequencyDays;
    const lastVerifiedAt = useDagi ? row.dagiLast : row.criminalLast;
    const rowStatus = (useDagi ? row.dagiStatus : row.criminalStatus) ?? "never";
    return {
      id: row.id,
      name: row.name,
      pid: row.pid,
      ...(row.dagiNumber ? { dagiNumber: row.dagiNumber } : {}),
      recordType: row.recordType,
      ...(row.policeStationId
        ? { thana: thanaNames.get(row.policeStationId) }
        : {}),
      status: rowStatus,
      ...(lastVerifiedAt ? { lastVerifiedAt } : {}),
      ...(lastVerifiedAt
        ? { nextVerificationDue: getNextVerificationDue(
            [{ verifiedAt: lastVerifiedAt, officerName: "—" }],
            frequencyDays
          ) }
        : {}),
      frequencyDays,
      periodLabel: dagiVerificationIntervalLabel(frequencyDays),
    };
  });

  return {
    criminalFrequencyDays,
    criminalPeriodLabel: dagiVerificationIntervalLabel(criminalFrequencyDays),
    criminal,
    dagiPeriods: DAGI_VERIFICATION_INTERVALS.map((interval) => ({
      key: interval.key,
      days: interval.value,
      en: interval.en,
      hi: interval.hi,
      counts: dagiByDays.get(interval.value) ?? emptyCounts(),
    })),
    items,
    total,
    page,
    limit,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    track,
    status,
    periodDays: track === "dagi" ? validPeriod : null,
  };
}
