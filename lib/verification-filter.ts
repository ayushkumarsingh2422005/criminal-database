import type { Document } from "mongodb";
import type { VerificationStatus } from "@/lib/verification-shared";

/** Same "due soon" window as getVerificationStatus. */
const DUE_SOON_DAYS_BEFORE = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

export const VERIFICATION_STATUS_VALUES: readonly VerificationStatus[] = [
  "overdue",
  "due_soon",
  "current",
  "never",
];

export function isVerificationStatusValue(value: string | null | undefined): value is VerificationStatus {
  return VERIFICATION_STATUS_VALUES.includes(value as VerificationStatus);
}

/** Positive whole number of days (1..3650) or null. */
export function parseDayCount(value: string | null | undefined): number | null {
  if (!value?.trim()) return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > 3650) return null;
  return n;
}

/** Aggregation expression: date of the latest verification, or null when never verified. */
export const LAST_VERIFIED_EXPR: Document = {
  $max: {
    $map: {
      input: { $ifNull: ["$verificationHistory", []] },
      as: "entry",
      in: {
        $convert: { input: "$$entry.verifiedAt", to: "date", onError: null, onNull: null },
      },
    },
  },
};

/** days may be a number or an aggregation expression (per-record interval). */
function daysAgo(days: number | Document, now: Date): Document {
  return { $subtract: [now, { $multiply: [days, DAY_MS] }] };
}

/**
 * Interval used for each record: an explicit override (dashboard/search preview),
 * otherwise the record's own interval, otherwise the default.
 */
export function effectiveIntervalExpr(
  defaultDays: number,
  override?: number | null
): number | Document {
  return override ?? { $ifNull: ["$verificationIntervalDays", defaultDays] };
}

/**
 * `$expr` condition matching getVerificationStatus():
 *  overdue  → last verified more than `frequencyDays` ago
 *  due_soon → within the last 7 days before the due date
 *  current  → verified recently enough
 *  never    → no (valid) verification entry
 */
export function verificationStatusExpr(
  status: VerificationStatus,
  frequencyDays: number | Document,
  now = new Date()
): Document {
  const overdueBefore = daysAgo(frequencyDays, now);
  const dueSoonBefore = daysAgo({ $subtract: [frequencyDays, DUE_SOON_DAYS_BEFORE] }, now);
  switch (status) {
    case "never":
      return { $eq: [LAST_VERIFIED_EXPR, null] };
    case "overdue":
      // null sorts below every date in BSON, so exclude never-verified explicitly.
      return {
        $and: [
          { $ne: [LAST_VERIFIED_EXPR, null] },
          { $lt: [LAST_VERIFIED_EXPR, overdueBefore] },
        ],
      };
    case "due_soon":
      return {
        $and: [
          { $gte: [LAST_VERIFIED_EXPR, overdueBefore] },
          { $lt: [LAST_VERIFIED_EXPR, dueSoonBefore] },
        ],
      };
    case "current":
    default:
      return { $gte: [LAST_VERIFIED_EXPR, dueSoonBefore] };
  }
}

/** Never verified, or last verified more than `days` ago. */
export function notVerifiedForExpr(days: number, now = new Date()): Document {
  return {
    $or: [
      { $eq: [LAST_VERIFIED_EXPR, null] },
      { $lt: [LAST_VERIFIED_EXPR, daysAgo(days, now)] },
    ],
  };
}
