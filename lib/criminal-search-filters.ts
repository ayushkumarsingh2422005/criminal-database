/** Client-safe search filter types and URL helpers (no MongoDB). */

export interface CriminalSearchFilters {
  name: string;
  pid: string;
  recordType: string;
  mobileNumber: string;
  fatherName: string;
  district: string;
  /** Permanent or present address police station ID */
  addressPoliceStation: string;
  /** Which address to match: any, permanent, or present */
  addressType: string;
  aadhaarNumber: string;
  /** Crime type on a criminal history row */
  historyCrimeType: string;
  historyYear: string;
  historyCasePS: string;
  /** Admin: address thana or case thana */
  thana: string;
  /** Admin: crime head id (murder, theft, ndps, …) */
  crimeHead: string;
  sectionAct: string;
  vehicleNumber: string;
  criminalStatus: string;
  identificationMarks: string;
  associateName: string;
  associateMobile: string;
  associateAadhaar: string;
  bailerName: string;
  /** overdue | due_soon | current | never (computed from last verification) */
  verificationStatus: string;
  /** Optional interval (days) to judge status against; empty = global setting */
  verificationInterval: string;
  /** Last verified more than N days ago (never verified also counts) */
  notVerifiedDays: string;
}

export const emptySearchFilters = (): CriminalSearchFilters => ({
  name: "",
  pid: "",
  recordType: "all",
  mobileNumber: "",
  fatherName: "",
  district: "",
  addressPoliceStation: "",
  addressType: "any",
  aadhaarNumber: "",
  historyCrimeType: "all",
  historyYear: "",
  historyCasePS: "",
  thana: "",
  crimeHead: "",
  sectionAct: "",
  vehicleNumber: "",
  criminalStatus: "all",
  identificationMarks: "",
  associateName: "",
  associateMobile: "",
  associateAadhaar: "",
  bailerName: "",
  verificationStatus: "all",
  verificationInterval: "",
  notVerifiedDays: "",
});

export function filtersToSearchParams(
  filters: CriminalSearchFilters,
  page: number,
  limit: number
): URLSearchParams {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  });
  Object.entries(filters).forEach(([k, v]) => {
    if (v && v !== "all" && v !== "any") params.set(k, v);
  });
  return params;
}

/** Same filter params as search, without pagination — for CSV export. */
export function filtersToExportParams(
  filters: CriminalSearchFilters,
  columns?: string[]
): URLSearchParams {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v && v !== "all" && v !== "any") params.set(k, v);
  });
  if (columns?.length) {
    params.set("columns", columns.join(","));
  }
  return params;
}
