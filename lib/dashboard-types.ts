/** Client-safe shapes returned by /api/dashboard/[block]. */

export const DASHBOARD_BLOCKS = [
  "totals",
  "crimeHeads",
  "thana",
  "geography",
  "verification",
  "years",
  "io",
  "transfers",
  "age",
] as const;

export type DashboardBlockId = (typeof DASHBOARD_BLOCKS)[number];

export type TotalsData = {
  total: number;
  byType: { criminal: number; dagi: number };
  byStatus: { value: string; en: string; hi: string; count: number }[];
};

export type CrimeHeadsData = {
  /** `cases` counts criminal-history rows; `people` counts distinct people. */
  items: { id: string; en: string; hi: string; cases: number; people: number }[];
  totalCases: number;
};

export type ThanaData = {
  mode: "address" | "case";
  items: { id: string; name: string; count: number; people: number }[];
  totalThanas: number;
};

export type GeographyData = {
  buckets: { id: "ramgarh" | "jharkhand" | "outside" | "unknown"; label: string; count: number }[];
  topDistricts: { district: string; count: number }[];
  total: number;
};

export type VerificationData = {
  /** Interval forced by the block's override, or null when each record uses its own. */
  frequencyDays: number | null;
  /** Default interval from Verification Settings (for records with none of their own). */
  defaultFrequencyDays: number;
  total: number;
  status: { overdue: number; due_soon: number; current: number; never: number };
  monthly: { month: string; verifications: number; withLocation: number }[];
};

export type YearsData = {
  items: { year: string; cases: number }[];
  totalCases: number;
};

export type IoData = {
  items: { id: string; name: string; count: number }[];
  unassigned: number;
  total: number;
};

export type TransfersData = {
  total: number;
  status: { pending: number; accepted: number; rejected: number; cancelled: number };
  monthly: { month: string; requests: number }[];
};

export type AgeData = {
  items: { id: string; label: string; count: number }[];
  total: number;
};

export type DashboardDataMap = {
  totals: TotalsData;
  crimeHeads: CrimeHeadsData;
  thana: ThanaData;
  geography: GeographyData;
  verification: VerificationData;
  years: YearsData;
  io: IoData;
  transfers: TransfersData;
  age: AgeData;
};
