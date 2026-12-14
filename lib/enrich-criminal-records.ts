import type { CriminalRecord } from "@/lib/criminal-mapper";
import { enrichAssignedIoNames } from "@/lib/enrich-io-names";
import {
  enrichVerificationFields,
  getVerificationFrequencyDays,
} from "@/lib/verification";

/** Dagi records are verified like everyone else; the old separate Dagi status fields stay empty. */
function clearLegacyDagiStatus(record: CriminalRecord): CriminalRecord {
  return {
    ...record,
    dagiVerificationStatus: undefined,
    dagiLastVerifiedAt: undefined,
    dagiNextVerificationDue: undefined,
  };
}

export async function enrichCriminalRecords(
  records: CriminalRecord[]
): Promise<CriminalRecord[]> {
  const defaultDays = await getVerificationFrequencyDays();
  const withVerification = records.map((record) => {
    // Each record uses its own interval, or the default when none was picked.
    const meta = enrichVerificationFields(
      record.verificationHistory,
      record.verificationIntervalDays ?? defaultDays
    );
    return clearLegacyDagiStatus({ ...record, ...meta });
  });
  return enrichAssignedIoNames(withVerification);
}

export async function enrichCriminalRecord(
  record: CriminalRecord
): Promise<CriminalRecord> {
  const [enriched] = await enrichCriminalRecords([record]);
  return enriched!;
}
