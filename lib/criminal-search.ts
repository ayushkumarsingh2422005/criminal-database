import "server-only";

import { ObjectId } from "mongodb";
import type { Filter } from "mongodb";
import type { Criminal } from "@/models/Criminal";
import { PoliceStationModel } from "@/models/PoliceStation";
import type { CriminalSearchFilters } from "@/lib/criminal-search-filters";
import {
  buildPoliceStationScopeFilter,
  mergeCriminalFilters,
} from "@/lib/admin-scope";
import { crimeHeadById } from "@/lib/crime-heads";
import { getVerificationFrequencyDays } from "@/lib/verification";
import {
  isVerificationStatusValue,
  effectiveIntervalExpr,
  notVerifiedForExpr,
  parseDayCount,
  verificationStatusExpr,
} from "@/lib/verification-filter";

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function regex(value: string) {
  return { $regex: escapeRegex(value), $options: "i" as const };
}

/** Patterns may include ^ and $ anchors; other characters are escaped. */
function patternRegex(pattern: string) {
  const anchoredStart = pattern.startsWith("^");
  const anchoredEnd = pattern.endsWith("$");
  const core = pattern.replace(/^\^/, "").replace(/\$$/, "");
  const body = escapeRegex(core);
  return {
    $regex: `${anchoredStart ? "^" : ""}${body}${anchoredEnd ? "$" : ""}`,
    $options: "i" as const,
  };
}

function pushRegex(conditions: Filter<Criminal>[], field: string, value: string | null) {
  if (!value?.trim()) return;
  conditions.push({ [field]: regex(value.trim()) } as Filter<Criminal>);
}

async function resolvePoliceStationObjectId(
  value: string | null
): Promise<ObjectId | null> {
  if (!value?.trim()) return null;
  const trimmed = value.trim();
  if (ObjectId.isValid(trimmed)) return new ObjectId(trimmed);
  const station = await PoliceStationModel.findByNameInsensitive(trimmed);
  return station?._id ?? null;
}

export async function buildCriminalFilter(
  params: URLSearchParams | CriminalSearchFilters,
  sessionScopeFilter?: Filter<Criminal> | null
): Promise<Filter<Criminal>> {
  const get = (key: keyof CriminalSearchFilters) =>
    params instanceof URLSearchParams
      ? params.get(key)
      : params[key] || null;

  const conditions: Filter<Criminal>[] = [];

  pushRegex(conditions, "name", get("name"));

  const idQuery = get("pid");
  if (idQuery?.trim()) {
    const rx = regex(idQuery.trim());
    conditions.push({
      $or: [{ pid: rx }, { dagiNumber: rx }],
    });
  }

  const recordType = get("recordType");
  if (recordType && recordType !== "all") {
    if (recordType === "dagi") {
      // Subset: only criminals marked as Dagi
      conditions.push({ recordType: "dagi" });
    } else if (recordType === "criminal") {
      // Criminals who are NOT marked Dagi (legacy docs count as non-dagi)
      conditions.push({ recordType: { $ne: "dagi" } });
    }
  }

  pushRegex(conditions, "mobileNumber", get("mobileNumber"));
  pushRegex(conditions, "fatherName", get("fatherName"));
  pushRegex(conditions, "aadhaarNumber", get("aadhaarNumber"));

  const criminalStatus = get("criminalStatus");
  if (criminalStatus && criminalStatus !== "all") {
    const statusAliases: Record<string, string[]> = {
      absconder: ["absconder", "absconding"],
      jail: ["jail", "arrested"],
      wanted: ["wanted", "active", "unknown", "deceased"],
      on_bail: ["on_bail", "released"],
    };
    const values = statusAliases[criminalStatus] ?? [criminalStatus];
    conditions.push({
      criminalStatus: values.length === 1 ? values[0] : { $in: values },
    });
  }

  const historyCrimeType = get("historyCrimeType");
  if (historyCrimeType && historyCrimeType !== "all") {
    conditions.push({ "criminalHistory.crimeType": historyCrimeType });
  }

  pushRegex(conditions, "criminalHistory.year", get("historyYear"));

  const district = get("district");
  if (district?.trim()) {
    conditions.push({
      $or: [
        { "permanentAddress.district": district.trim() },
        { "presentAddress.district": district.trim() },
      ],
    });
  }

  const addressPsId = await resolvePoliceStationObjectId(get("addressPoliceStation"));
  if (addressPsId) {
    const addressType = get("addressType") || "any";
    if (addressType === "permanent") {
      conditions.push({ "permanentAddress.policeStationId": addressPsId });
    } else if (addressType === "present") {
      conditions.push({ "presentAddress.policeStationId": addressPsId });
    } else {
      conditions.push({
        $or: [
          { "permanentAddress.policeStationId": addressPsId },
          { "presentAddress.policeStationId": addressPsId },
        ],
      });
    }
  }

  pushRegex(conditions, "criminalHistory.sectionAct", get("sectionAct"));

  const thanaId = await resolvePoliceStationObjectId(get("thana"));
  if (thanaId) {
    conditions.push({
      $or: [
        { "permanentAddress.policeStationId": thanaId },
        { "presentAddress.policeStationId": thanaId },
        { "criminalHistory.casePoliceStationId": thanaId },
        { "criminalHistory.policeStationId": thanaId },
      ],
    });
  }

  const head = crimeHeadById(get("crimeHead"));
  if (head) {
    conditions.push({
      $or: head.patterns.map((pattern) => ({
        "criminalHistory.crimeType": patternRegex(pattern),
      })),
    });
  }

  const historyPsId = await resolvePoliceStationObjectId(get("historyCasePS"));
  if (historyPsId) {
    conditions.push({
      $or: [
        { "criminalHistory.casePoliceStationId": historyPsId },
        { "criminalHistory.policeStationId": historyPsId },
      ],
    });
  }

  const vehicleNumber = get("vehicleNumber");
  if (vehicleNumber?.trim()) {
    const r = regex(vehicleNumber.trim());
    conditions.push({
      $or: [{ "vehicles.vehicleNumber": r }, { "vehicles.otherDetails": r }],
    });
  }

  pushRegex(
    conditions,
    "physicalDescription.identificationMarks",
    get("identificationMarks")
  );

  const associateName = get("associateName");
  if (associateName?.trim()) {
    const r = regex(associateName.trim());
    conditions.push({
      $or: [
        { "closeRelatives.name": r },
        { "gangMembers.name": r },
        { "bailers.name": r },
        { "closeRelatives.relation": r },
        { "gangMembers.relation": r },
      ],
    });
  }

  const associateMobile = get("associateMobile");
  if (associateMobile?.trim()) {
    const r = regex(associateMobile.trim());
    conditions.push({
      $or: [
        { "closeRelatives.mobileNumber": r },
        { "gangMembers.mobileNumber": r },
        { "bailers.mobileNumber": r },
      ],
    });
  }

  const associateAadhaar = get("associateAadhaar");
  if (associateAadhaar?.trim()) {
    const r = regex(associateAadhaar.trim());
    conditions.push({
      $or: [
        { "closeRelatives.aadhaarNumber": r },
        { "gangMembers.aadhaarNumber": r },
        { "bailers.aadhaarNumber": r },
      ],
    });
  }

  const bailerName = get("bailerName");
  if (bailerName?.trim()) {
    const r = regex(bailerName.trim());
    conditions.push({
      $or: [{ "bailers.name": r }, { "bailers.fatherName": r }],
    });
  }

  const verificationStatus = get("verificationStatus");
  if (isVerificationStatusValue(verificationStatus)) {
    // Explicit override previews one interval for everyone; otherwise each record's own
    // interval (falling back to the default) is used.
    const interval = effectiveIntervalExpr(
      await getVerificationFrequencyDays(),
      parseDayCount(get("verificationInterval"))
    );
    conditions.push({
      $expr: verificationStatusExpr(verificationStatus, interval),
    } as Filter<Criminal>);
  }

  const notVerifiedDays = parseDayCount(get("notVerifiedDays"));
  if (notVerifiedDays) {
    conditions.push({ $expr: notVerifiedForExpr(notVerifiedDays) } as Filter<Criminal>);
  }

  let filter: Filter<Criminal> = {};
  if (conditions.length === 1) filter = conditions[0]!;
  else if (conditions.length > 1) filter = { $and: conditions };

  if (sessionScopeFilter && Object.keys(sessionScopeFilter).length > 0) {
    filter = mergeCriminalFilters(filter, sessionScopeFilter);
  }

  return filter;
}
