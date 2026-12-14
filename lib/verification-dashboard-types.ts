import type { VerificationStatus } from "@/lib/verification-shared";

export type VerificationStatusCounts = Record<VerificationStatus | "total", number>;

export type VerificationDashboardRow = {
  id: string;
  name: string;
  pid: string;
  dagiNumber?: string;
  recordType: "criminal" | "dagi";
  thana?: string;
  status: VerificationStatus;
  lastVerifiedAt?: string;
  nextVerificationDue?: string;
  frequencyDays: number;
  periodLabel: string;
};

/** People grouped by the interval they are actually judged against. */
export type IntervalSummary = {
  days: number;
  /** True when this is the default interval from Verification Settings. */
  isDefault: boolean;
  /** How many of these people picked this interval themselves (the rest follow the default). */
  chosen: number;
  counts: VerificationStatusCounts;
};

export type VerificationDashboard = {
  criminalFrequencyDays: number;
  criminalPeriodLabel: string;
  criminal: VerificationStatusCounts;
  /** One row per interval in use, shortest first. */
  intervals: IntervalSummary[];
  /** People with their own interval vs. those following the default. */
  ownInterval: number;
  usingDefault: number;
  items: VerificationDashboardRow[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  status: VerificationStatus | null;
  intervalDays: number | null;
};
