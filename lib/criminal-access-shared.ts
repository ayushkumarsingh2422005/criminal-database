/** Client-safe helpers for criminal read vs write access by police station.
 *
 * The thana on the person's address manages the record.
 * The record is also shown at every thana named on a case, as view only.
 */

export type CriminalPsRef = {
  permanentAddress?: { policeStationId?: string };
  presentAddress?: { policeStationId?: string };
  criminalHistory?: { casePoliceStationId?: string }[];
};

function matchesStation(value: string | undefined, policeStationId: string): boolean {
  const id = policeStationId.trim();
  if (!id) return false;
  return value?.trim() === id;
}

/** Permanent or present address is at this thana — that thana manages the person. */
export function criminalManagedByPoliceStationId(
  criminal: CriminalPsRef,
  policeStationId: string
): boolean {
  return (
    matchesStation(criminal.permanentAddress?.policeStationId, policeStationId) ||
    matchesStation(criminal.presentAddress?.policeStationId, policeStationId)
  );
}

/** Address thana, or any thana that has a case on this record. */
export function criminalBelongsToPoliceStationId(
  criminal: CriminalPsRef,
  policeStationId: string
): boolean {
  if (criminalManagedByPoliceStationId(criminal, policeStationId)) return true;

  for (const row of criminal.criminalHistory ?? []) {
    if (matchesStation(row.casePoliceStationId, policeStationId)) return true;
  }

  return false;
}

/** Create, edit, delete, verify, or upload — address thana only (superadmin: any). */
export function canManageCriminalRecord(
  role: string,
  userPoliceStationId: string | undefined,
  criminal: CriminalPsRef
): boolean {
  if (role === "superadmin") return true;
  if (role === "admin" && userPoliceStationId) {
    return criminalManagedByPoliceStationId(criminal, userPoliceStationId);
  }
  return false;
}
