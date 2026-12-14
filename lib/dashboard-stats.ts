import "server-only";

import { ObjectId, type Document } from "mongodb";
import type { SessionPayload } from "@/lib/types";
import { AuthError } from "@/lib/auth";
import {
  buildSessionCriminalScopeFilter,
  getScopedPoliceStationId,
  isSuperAdmin,
} from "@/lib/admin-scope";
import { buildCriminalFilter } from "@/lib/criminal-search";
import { getCriminalCollection } from "@/models/Criminal";
import { getTransferCollection } from "@/models/CriminalTransfer";
import { PoliceStationModel } from "@/models/PoliceStation";
import { AdminModel } from "@/models/Admin";
import { CRIME_HEADS, crimeHeadById, type CrimeHead } from "@/lib/crime-heads";
import { CRIMINAL_STATUSES, normalizeCriminalStatus } from "@/lib/criminal-status";
import { getVerificationFrequencyDays } from "@/lib/verification";
import { getVerificationStatus } from "@/lib/verification-shared";
import { parseDayCount } from "@/lib/verification-filter";
import type {
  AgeData,
  CrimeHeadsData,
  DashboardBlockId,
  DashboardDataMap,
  GeographyData,
  IoData,
  ThanaData,
  TotalsData,
  TransfersData,
  VerificationData,
  YearsData,
} from "@/lib/dashboard-types";
import { DASHBOARD_BLOCKS } from "@/lib/dashboard-types";

const PERSON_KEYS = ["thana", "crimeHead", "recordType", "criminalStatus"] as const;
const SEED_OFFICER = "System (initial seed)";

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Patterns may carry ^ / $ anchors; everything else is escaped. */
function patternSource(pattern: string) {
  const start = pattern.startsWith("^");
  const end = pattern.endsWith("$");
  const core = pattern.replace(/^\^/, "").replace(/\$$/, "");
  return `${start ? "^" : ""}${escapeRegex(core)}${end ? "$" : ""}`;
}

function headSource(head: CrimeHead) {
  return `(?:${head.patterns.map(patternSource).join("|")})`;
}

function intParam(params: URLSearchParams, key: string, allowed: number[], fallback: number) {
  const n = Number(params.get(key));
  return allowed.includes(n) ? n : fallback;
}

function monthKey(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Last `months` calendar months ending with the current one, oldest first. */
function lastMonths(months: number): string[] {
  const now = new Date();
  const result: string[] = [];
  for (let i = months - 1; i >= 0; i -= 1) {
    result.push(monthKey(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1))));
  }
  return result;
}

/** Person-level filter: role scope plus the block's own filters (search rules). */
async function personMatch(
  session: SessionPayload,
  params: URLSearchParams
): Promise<Document> {
  const picked = new URLSearchParams();
  for (const key of PERSON_KEYS) {
    const value = params.get(key);
    if (value && value !== "all") picked.set(key, value);
  }
  const scope = await buildSessionCriminalScopeFilter(session);
  return (await buildCriminalFilter(picked, scope)) as Document;
}

/** Case-level conditions applied after unwinding criminalHistory. */
function caseConditions(params: URLSearchParams): Document[] {
  const conditions: Document[] = [];
  const thana = params.get("thana");
  if (thana && ObjectId.isValid(thana)) {
    const oid = new ObjectId(thana);
    conditions.push({
      $or: [
        { "criminalHistory.casePoliceStationId": oid },
        { "criminalHistory.policeStationId": oid },
      ],
    });
  }
  const head = crimeHeadById(params.get("crimeHead"));
  if (head) {
    conditions.push({
      "criminalHistory.crimeType": { $regex: headSource(head), $options: "i" },
    });
  }
  return conditions;
}

function pushCaseMatch(pipeline: Document[], params: URLSearchParams) {
  const conditions = caseConditions(params);
  if (conditions.length === 1) pipeline.push({ $match: conditions[0] });
  else if (conditions.length > 1) pipeline.push({ $match: { $and: conditions } });
}

async function totals(session: SessionPayload, params: URLSearchParams): Promise<TotalsData> {
  const col = await getCriminalCollection();
  const match = await personMatch(session, params);
  const [res] = await col
    .aggregate<{
      total: { n: number }[];
      byType: { _id: string; n: number }[];
      byStatus: { _id: string | null; n: number }[];
    }>([
      { $match: match },
      {
        $facet: {
          total: [{ $count: "n" }],
          byType: [
            {
              $group: {
                _id: { $cond: [{ $eq: ["$recordType", "dagi"] }, "dagi", "criminal"] },
                n: { $sum: 1 },
              },
            },
          ],
          byStatus: [{ $group: { _id: "$criminalStatus", n: { $sum: 1 } } }],
        },
      },
    ])
    .toArray();

  const statusCounts = new Map<string, number>(CRIMINAL_STATUSES.map((s) => [s.value, 0]));
  for (const row of res?.byStatus ?? []) {
    const key = normalizeCriminalStatus(row._id);
    statusCounts.set(key, (statusCounts.get(key) ?? 0) + row.n);
  }
  const typeCount = (id: string) => res?.byType.find((r) => r._id === id)?.n ?? 0;

  return {
    total: res?.total[0]?.n ?? 0,
    byType: { criminal: typeCount("criminal"), dagi: typeCount("dagi") },
    byStatus: CRIMINAL_STATUSES.map((s) => ({
      value: s.value,
      en: s.en,
      hi: s.hi,
      count: statusCounts.get(s.value) ?? 0,
    })),
  };
}

async function crimeHeads(
  session: SessionPayload,
  params: URLSearchParams
): Promise<CrimeHeadsData> {
  const col = await getCriminalCollection();
  const pipeline: Document[] = [
    { $match: await personMatch(session, params) },
    { $unwind: "$criminalHistory" },
  ];
  pushCaseMatch(pipeline, params);
  pipeline.push(
    {
      $addFields: {
        head: {
          $switch: {
            branches: CRIME_HEADS.map((head) => ({
              case: {
                $regexMatch: {
                  input: { $ifNull: ["$criminalHistory.crimeType", ""] },
                  regex: headSource(head),
                  options: "i",
                },
              },
              then: head.id,
            })),
            default: "unclassified",
          },
        },
      },
    },
    { $group: { _id: "$head", cases: { $sum: 1 }, people: { $addToSet: "$_id" } } },
    { $project: { cases: 1, people: { $size: "$people" } } }
  );

  const rows = await col.aggregate<{ _id: string; cases: number; people: number }>(pipeline).toArray();
  const byId = new Map(rows.map((r) => [r._id, r]));

  const items = [
    ...CRIME_HEADS.map((head) => ({
      id: head.id,
      en: head.en,
      hi: head.hi,
      cases: byId.get(head.id)?.cases ?? 0,
      people: byId.get(head.id)?.people ?? 0,
    })),
    {
      id: "unclassified",
      en: "Unclassified",
      hi: "अवर्गीकृत",
      cases: byId.get("unclassified")?.cases ?? 0,
      people: byId.get("unclassified")?.people ?? 0,
    },
  ]
    .filter((item) => item.cases > 0)
    .sort((a, b) => b.cases - a.cases);

  return { items, totalCases: items.reduce((sum, item) => sum + item.cases, 0) };
}

async function thana(session: SessionPayload, params: URLSearchParams): Promise<ThanaData> {
  const col = await getCriminalCollection();
  const mode = params.get("mode") === "case" ? "case" : "address";
  const limit = intParam(params, "limit", [5, 10, 20, 100], 10);
  // The thana picker is the thing being charted here, so it is not applied as a filter.
  const filterParams = new URLSearchParams(params);
  filterParams.delete("thana");
  const match = await personMatch(session, filterParams);

  let rows: { _id: ObjectId | null; count: number; people: number }[];
  if (mode === "address") {
    rows = await col
      .aggregate<{ _id: ObjectId | null; count: number; people: number }>([
        { $match: match },
        {
          $group: {
            _id: {
              $ifNull: ["$permanentAddress.policeStationId", "$presentAddress.policeStationId"],
            },
            count: { $sum: 1 },
          },
        },
        { $addFields: { people: "$count" } },
      ])
      .toArray();
  } else {
    const pipeline: Document[] = [{ $match: match }, { $unwind: "$criminalHistory" }];
    const head = crimeHeadById(params.get("crimeHead"));
    if (head) {
      pipeline.push({
        $match: { "criminalHistory.crimeType": { $regex: headSource(head), $options: "i" } },
      });
    }
    pipeline.push(
      {
        $group: {
          _id: {
            $ifNull: [
              "$criminalHistory.casePoliceStationId",
              "$criminalHistory.policeStationId",
            ],
          },
          count: { $sum: 1 },
          people: { $addToSet: "$_id" },
        },
      },
      { $project: { count: 1, people: { $size: "$people" } } }
    );
    rows = await col.aggregate<{ _id: ObjectId | null; count: number; people: number }>(pipeline).toArray();
  }

  rows.sort((a, b) => b.count - a.count);
  const names = await PoliceStationModel.findNameMapByIds(
    rows.map((r) => r._id).filter((id): id is ObjectId => id instanceof ObjectId)
  );

  return {
    mode,
    totalThanas: rows.length,
    items: rows.slice(0, limit).map((r) => ({
      id: r._id ? r._id.toString() : "none",
      name: r._id ? names.get(r._id.toString()) ?? "Unknown thana" : "No thana recorded",
      count: r.count,
      people: r.people,
    })),
  };
}

const JHARKHAND_RE = /jharkhand|झारखण्ड|झारखंड/i;
const RAMGARH_RE = /ramgarh|रामगढ़|रामगढ/i;

async function geography(
  session: SessionPayload,
  params: URLSearchParams
): Promise<GeographyData> {
  const col = await getCriminalCollection();
  const limit = intParam(params, "limit", [5, 10, 20, 100], 10);
  const rows = await col
    .aggregate<{ _id: { district: string | null; state: string | null }; count: number }>([
      { $match: await personMatch(session, params) },
      {
        $group: {
          _id: {
            district: { $ifNull: ["$permanentAddress.district", "$presentAddress.district"] },
            state: { $ifNull: ["$permanentAddress.state", "$presentAddress.state"] },
          },
          count: { $sum: 1 },
        },
      },
    ])
    .toArray();

  const buckets = { ramgarh: 0, jharkhand: 0, outside: 0, unknown: 0 };
  const districts = new Map<string, number>();
  let total = 0;
  for (const row of rows) {
    const district = row._id.district?.trim() ?? "";
    const state = row._id.state?.trim() ?? "";
    total += row.count;

    if (district) districts.set(district, (districts.get(district) ?? 0) + row.count);

    if (state && !JHARKHAND_RE.test(state)) buckets.outside += row.count;
    else if (district && RAMGARH_RE.test(district)) buckets.ramgarh += row.count;
    else if (district || state) buckets.jharkhand += row.count;
    else buckets.unknown += row.count;
  }

  return {
    total,
    buckets: [
      { id: "ramgarh", label: "Ramgarh district", count: buckets.ramgarh },
      { id: "jharkhand", label: "Other Jharkhand districts", count: buckets.jharkhand },
      { id: "outside", label: "Outside Jharkhand", count: buckets.outside },
      { id: "unknown", label: "Address not recorded", count: buckets.unknown },
    ],
    topDistricts: [...districts.entries()]
      .map(([district, count]) => ({ district, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit),
  };
}

async function verification(
  session: SessionPayload,
  params: URLSearchParams
): Promise<VerificationData> {
  const col = await getCriminalCollection();
  const months = intParam(params, "months", [3, 6, 12], 6);
  const defaultFrequencyDays = await getVerificationFrequencyDays();
  const override = parseDayCount(params.get("interval"));
  // Without an override every record is judged against its own interval (or the default).
  const match = await personMatch(session, params);

  const monthList = lastMonths(months);
  const startIso = `${monthList[0]}-01T00:00:00.000Z`;

  const [people, monthlyRows] = await Promise.all([
    col
      .aggregate<{ last?: string | Date; interval?: number | null }>([
        { $match: match },
        {
          $project: {
            last: { $max: "$verificationHistory.verifiedAt" },
            interval: "$verificationIntervalDays",
          },
        },
      ])
      .toArray(),
    col
      .aggregate<{ _id: string; verifications: number; withLocation: number }>([
        { $match: match },
        { $unwind: "$verificationHistory" },
        {
          $match: {
            "verificationHistory.verifiedAt": { $gte: startIso },
            "verificationHistory.officerName": { $ne: SEED_OFFICER },
          },
        },
        {
          $group: {
            _id: { $substrCP: ["$verificationHistory.verifiedAt", 0, 7] },
            verifications: { $sum: 1 },
            withLocation: {
              $sum: { $cond: [{ $gt: ["$verificationHistory.location", null] }, 1, 0] },
            },
          },
        },
      ])
      .toArray(),
  ]);

  const status = { overdue: 0, due_soon: 0, current: 0, never: 0 };
  for (const person of people) {
    const last = person.last ? new Date(person.last).toISOString() : undefined;
    const key = last
      ? getVerificationStatus(
          [{ verifiedAt: last, officerName: "—" }],
          override ?? person.interval ?? defaultFrequencyDays
        )
      : "never";
    status[key] += 1;
  }

  const byMonth = new Map(monthlyRows.map((r) => [r._id, r]));
  return {
    frequencyDays: override,
    defaultFrequencyDays,
    total: people.length,
    status,
    monthly: monthList.map((month) => ({
      month,
      verifications: byMonth.get(month)?.verifications ?? 0,
      withLocation: byMonth.get(month)?.withLocation ?? 0,
    })),
  };
}

async function years(session: SessionPayload, params: URLSearchParams): Promise<YearsData> {
  const col = await getCriminalCollection();
  const range = Number(params.get("range"));
  const span = range === 5 || range === 10 || range === 20 ? range : 10;
  const pipeline: Document[] = [
    { $match: await personMatch(session, params) },
    { $unwind: "$criminalHistory" },
  ];
  pushCaseMatch(pipeline, params);
  pipeline.push({
    $project: { year: "$criminalHistory.year", fir: "$criminalHistory.firDate" },
  });

  const rows = await col.aggregate<{ year?: string; fir?: string }>(pipeline).toArray();
  const counts = new Map<number, number>();
  for (const row of rows) {
    const fromYear = /(?:19|20)\d{2}/.exec(row.year ?? "")?.[0];
    const fromFir = /^(?:19|20)\d{2}/.exec(row.fir ?? "")?.[0];
    const year = Number(fromYear ?? fromFir);
    if (!Number.isFinite(year)) continue;
    counts.set(year, (counts.get(year) ?? 0) + 1);
  }

  const currentYear = new Date().getUTCFullYear();
  const items: YearsData["items"] = [];
  for (let year = currentYear - span + 1; year <= currentYear; year += 1) {
    items.push({ year: String(year), cases: counts.get(year) ?? 0 });
  }
  return { items, totalCases: items.reduce((sum, item) => sum + item.cases, 0) };
}

async function io(session: SessionPayload, params: URLSearchParams): Promise<IoData> {
  if (session.role === "io") {
    throw new AuthError("Not available for investigation officers", 403);
  }
  const col = await getCriminalCollection();
  const limit = intParam(params, "limit", [5, 10, 20, 100], 10);
  const rows = await col
    .aggregate<{ _id: ObjectId | null; count: number }>([
      { $match: await personMatch(session, params) },
      { $group: { _id: { $ifNull: ["$assignedIoId", null] }, count: { $sum: 1 } } },
    ])
    .toArray();

  const admins = await AdminModel.findAll();
  const names = new Map(admins.map((a) => [a._id!.toString(), a.name]));
  const assigned = rows
    .filter((r) => r._id)
    .sort((a, b) => b.count - a.count);

  return {
    total: rows.reduce((sum, r) => sum + r.count, 0),
    unassigned: rows.find((r) => !r._id)?.count ?? 0,
    items: assigned.slice(0, limit).map((r) => ({
      id: r._id!.toString(),
      name: names.get(r._id!.toString()) ?? "Unknown officer",
      count: r.count,
    })),
  };
}

async function transfers(
  session: SessionPayload,
  params: URLSearchParams
): Promise<TransfersData> {
  if (session.role === "io") {
    throw new AuthError("Not available for investigation officers", 403);
  }
  const col = await getTransferCollection();
  const months = intParam(params, "months", [3, 6, 12], 6);
  const monthList = lastMonths(months);
  const start = new Date(`${monthList[0]}-01T00:00:00.000Z`);

  let match: Document = {};
  if (!isSuperAdmin(session)) {
    const psId = await getScopedPoliceStationId(session);
    const direction = params.get("direction");
    if (direction === "incoming") match = { toPoliceStationId: psId };
    else if (direction === "outgoing") match = { fromPoliceStationId: psId };
    else match = { $or: [{ fromPoliceStationId: psId }, { toPoliceStationId: psId }] };
  }

  const [statusRows, monthlyRows] = await Promise.all([
    col
      .aggregate<{ _id: string; n: number }>([
        { $match: match },
        { $group: { _id: "$status", n: { $sum: 1 } } },
      ])
      .toArray(),
    col
      .aggregate<{ _id: string; n: number }>([
        { $match: { ...match, createdAt: { $gte: start } } },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            n: { $sum: 1 },
          },
        },
      ])
      .toArray(),
  ]);

  const status = { pending: 0, accepted: 0, rejected: 0, cancelled: 0 };
  for (const row of statusRows) {
    if (row._id in status) status[row._id as keyof typeof status] = row.n;
  }
  const byMonth = new Map(monthlyRows.map((r) => [r._id, r.n]));
  return {
    total: Object.values(status).reduce((sum, n) => sum + n, 0),
    status,
    monthly: monthList.map((month) => ({ month, requests: byMonth.get(month) ?? 0 })),
  };
}

const AGE_BUCKETS = [
  { id: "under18", label: "Under 18", min: 0, max: 17 },
  { id: "18_25", label: "18–25", min: 18, max: 25 },
  { id: "26_35", label: "26–35", min: 26, max: 35 },
  { id: "36_45", label: "36–45", min: 36, max: 45 },
  { id: "46_60", label: "46–60", min: 46, max: 60 },
  { id: "over60", label: "Over 60", min: 61, max: 200 },
] as const;

function ageFromDob(dob?: string): number | null {
  if (!dob) return null;
  const date = new Date(dob);
  if (Number.isNaN(date.getTime())) return null;
  const now = new Date();
  let age = now.getUTCFullYear() - date.getUTCFullYear();
  const beforeBirthday =
    now.getUTCMonth() < date.getUTCMonth() ||
    (now.getUTCMonth() === date.getUTCMonth() && now.getUTCDate() < date.getUTCDate());
  if (beforeBirthday) age -= 1;
  return age >= 0 && age <= 120 ? age : null;
}

async function age(session: SessionPayload, params: URLSearchParams): Promise<AgeData> {
  const col = await getCriminalCollection();
  const rows = await col
    .aggregate<{ dateOfBirth?: string }>([
      { $match: await personMatch(session, params) },
      { $project: { dateOfBirth: 1 } },
    ])
    .toArray();

  const counts = new Map<string, number>();
  for (const row of rows) {
    const years = ageFromDob(row.dateOfBirth);
    const bucket =
      years == null ? "unknown" : AGE_BUCKETS.find((b) => years >= b.min && years <= b.max)?.id;
    if (bucket) counts.set(bucket, (counts.get(bucket) ?? 0) + 1);
  }

  return {
    total: rows.length,
    items: [
      ...AGE_BUCKETS.map((b) => ({ id: b.id, label: b.label, count: counts.get(b.id) ?? 0 })),
      { id: "unknown", label: "Date of birth missing", count: counts.get("unknown") ?? 0 },
    ],
  };
}

const HANDLERS: {
  [K in DashboardBlockId]: (
    session: SessionPayload,
    params: URLSearchParams
  ) => Promise<DashboardDataMap[K]>;
} = { totals, crimeHeads, thana, geography, verification, years, io, transfers, age };

export function isDashboardBlock(value: string): value is DashboardBlockId {
  return (DASHBOARD_BLOCKS as readonly string[]).includes(value);
}

export async function getDashboardBlock<K extends DashboardBlockId>(
  session: SessionPayload,
  block: K,
  params: URLSearchParams
): Promise<DashboardDataMap[K]> {
  return HANDLERS[block](session, params) as Promise<DashboardDataMap[K]>;
}
