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
import { isDagi } from "@/lib/record-type";
import type {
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
  lastVerifiedAt?: unknown;
  verificationIntervalDays?: number | null;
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
          lastVerifiedAt: { $max: "$verificationHistory.verifiedAt" },
          verificationIntervalDays: 1,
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

  type Classified = {
    id: string;
    name: string;
    pid: string;
    dagiNumber?: string;
    recordType: "criminal" | "dagi";
    policeStationId?: string;
    criminalStatus: VerificationStatus;
    criminalLast?: string;
    frequencyDays: number;
  };

  const classified: Classified[] = docs.map((doc) => {
    const recordType = isDagi(doc.recordType) ? "dagi" : "criminal";
    const criminalLast = asIso(doc.lastVerifiedAt);
    // A record's own interval wins; the default only fills in when it has none.
    const frequencyDays = doc.verificationIntervalDays ?? criminalFrequencyDays;
    const criminalStatus = statusFromLast(criminalLast, frequencyDays);
    addCount(criminal, criminalStatus);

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
      frequencyDays,
    };
  });

  const track = query.track === "criminal" ? "criminal" : null;
  const status = query.status && isStatus(query.status) ? query.status : null;

  const page = Math.max(1, query.page ?? 1);
  const limit = Math.min(50, Math.max(1, query.limit ?? 15));

  let matched: Classified[] = [];
  if (status) {
    matched = classified.filter((row) => row.criminalStatus === status);
  }

  matched.sort((a, b) => {
    const aLast = a.criminalLast;
    const bLast = b.criminalLast;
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
    const frequencyDays = row.frequencyDays;
    const lastVerifiedAt = row.criminalLast;
    const rowStatus = row.criminalStatus;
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
      periodLabel: `Every ${frequencyDays} days`,
    };
  });

  return {
    criminalFrequencyDays,
    criminalPeriodLabel: `Default: every ${criminalFrequencyDays} days`,
    criminal,
    dagiPeriods: [],
    items,
    total,
    page,
    limit,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    track,
    status,
    periodDays: null,
  };
}
