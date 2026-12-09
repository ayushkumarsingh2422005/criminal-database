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

export type DagiPeriodSummary = {
  key: "monthly" | "quarterly" | "half_yearly" | "yearly";
  days: number;
  en: string;
  hi: string;
  counts: VerificationStatusCounts;
};

export type VerificationDashboard = {
  criminalFrequencyDays: number;
  criminalPeriodLabel: string;
  criminal: VerificationStatusCounts;
  dagiPeriods: DagiPeriodSummary[];
  items: VerificationDashboardRow[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  track: "criminal" | "dagi" | null;
  status: VerificationStatus | null;
  periodDays: number | null;
};
