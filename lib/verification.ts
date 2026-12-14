import "server-only";

import type { VerificationRecord } from "@/models/Criminal";
import { AppSettingsModel } from "@/models/AppSettings";
import {
  DEFAULT_VERIFICATION_FREQUENCY_DAYS,
  getNextVerificationDue,
  getVerificationStatus,
  sortVerificationHistory,
  type VerificationEnrichment,
} from "@/lib/verification-shared";

export type { VerificationStatus, VerificationEnrichment } from "@/lib/verification-shared";
export {
  DEFAULT_VERIFICATION_SEED_DATE,
  DEFAULT_VERIFICATION_FREQUENCY_DAYS,
  getLastVerification,
  getNextVerificationDue,
  getVerificationStatus,
  parseVerificationHistoryInput,
  parseVerificationLocation,
  parseVerifiedAtFromClient,
  sortVerificationHistory,
  VERIFICATION_STATUS_LABELS,
} from "@/lib/verification-shared";

export async function getVerificationFrequencyDays(): Promise<number> {
  const settings = await AppSettingsModel.get();
  const days = settings.verificationFrequencyDays;
  return Number.isFinite(days) && days > 0 ? days : DEFAULT_VERIFICATION_FREQUENCY_DAYS;
}

export async function getVerificationSettings(): Promise<{
  defaultDays: number;
  intervals: number[];
}> {
  const settings = await AppSettingsModel.get();
  return {
    defaultDays: await getVerificationFrequencyDays(),
    intervals: settings.verificationIntervals ?? [],
  };
}

/**
 * Error text when `days` is not one of the admin-defined intervals, otherwise null.
 * A record may keep the interval it already has even if the admin later removed it.
 */
export async function checkVerificationInterval(
  days: number | null | undefined,
  current?: number | null
): Promise<string | null> {
  if (days == null) return null;
  if (current != null && days === current) return null;
  const { intervals } = await getVerificationSettings();
  if (intervals.includes(days)) return null;
  return "Pick a verification interval from the list set in Verification Settings";
}

/** `frequencyDays` is the record's own interval, or the default when it has none. */
export function enrichVerificationFields(
  history: VerificationRecord[] | undefined,
  frequencyDays: number
): VerificationEnrichment {
  const sorted = sortVerificationHistory(history ?? []);
  const last = sorted[0];
  return {
    verificationHistory: sorted,
    verificationStatus: getVerificationStatus(sorted, frequencyDays),
    verificationFrequencyDays: frequencyDays,
    lastVerifiedAt: last?.verifiedAt,
    nextVerificationDue: getNextVerificationDue(sorted, frequencyDays),
  };
}
