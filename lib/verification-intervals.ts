/**
 * Verification intervals (client-safe).
 *
 * Superadmin keeps a short list of allowed intervals (in days) plus one default.
 * Each record may pick one of them; records without a pick follow the default.
 */

export const DEFAULT_VERIFICATION_INTERVALS: number[] = [7, 15, 30, 45, 60, 90, 180, 365];
export const DEFAULT_VERIFICATION_DEFAULT_DAYS = 30;
export const MAX_VERIFICATION_INTERVAL_DAYS = 365;

/** "Every 30 days" plus a friendly name for the common ones. */
export function verificationIntervalLabel(days: number): string {
  const names: Record<number, string> = {
    7: "weekly",
    15: "fortnightly",
    30: "monthly",
    90: "quarterly",
    180: "half-yearly",
    365: "yearly",
  };
  const name = names[days];
  return name ? `Every ${days} days (${name})` : `Every ${days} days`;
}

/** Whole number of days within 1..365, or null. */
export function parseIntervalDays(value: unknown): number | null {
  if (value == null || value === "") return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  const rounded = Math.round(n);
  if (rounded < 1 || rounded > MAX_VERIFICATION_INTERVAL_DAYS) return null;
  return rounded;
}

/** Clean, de-duplicated, ascending list; always contains `defaultDays`. */
export function normalizeIntervalList(raw: unknown, defaultDays: number): number[] {
  const list = Array.isArray(raw) ? raw : [];
  const set = new Set<number>();
  for (const item of list) {
    const n = parseIntervalDays(item);
    if (n) set.add(n);
  }
  set.add(defaultDays);
  return [...set].sort((a, b) => a - b);
}
