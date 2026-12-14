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

/** Allowed "interval" overrides offered in the UI (days). */
export const VERIFICATION_INTERVAL_OPTIONS = [7, 15, 30, 45, 60, 90, 180] as const;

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

function daysAgo(days: number, now: Date) {
  return new Date(now.getTime() - days * DAY_MS);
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
  frequencyDays: number,
  now = new Date()
): Document {
  const overdueBefore = daysAgo(frequencyDays, now);
  const dueSoonBefore = daysAgo(frequencyDays - DUE_SOON_DAYS_BEFORE, now);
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
