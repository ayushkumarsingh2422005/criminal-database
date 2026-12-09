import { DEFAULT_STATE } from "@/lib/indian-states";
import "server-only";

import { ObjectId, type Filter } from "mongodb";
import type { Criminal, CriminalAddress } from "@/models/Criminal";
import { AdminModel } from "@/models/Admin";
import { AuthError, isIo } from "@/lib/auth";
import type { SessionPayload } from "@/lib/types";

export function isSuperAdmin(session: SessionPayload): boolean {
  return session.role === "superadmin";
}

export async function getScopedPoliceStationId(
  session: SessionPayload
): Promise<ObjectId | null> {
  if (isSuperAdmin(session)) return null;

  if (session.policeStationId && ObjectId.isValid(session.policeStationId)) {
    return new ObjectId(session.policeStationId);
  }

  const admin = await AdminModel.findById(session.sub);
  if (!admin?.policeStationId) {
    throw new AuthError(
      "Your account is not assigned to a police station. Contact superadmin.",
      403
    );
  }
  return admin.policeStationId;
}

export function buildIoAssignmentFilter(ioId: string | ObjectId): Filter<Criminal> {
  const oid = typeof ioId === "string" ? new ObjectId(ioId) : ioId;
  return { assignedIoId: oid };
}

export async function buildSessionCriminalScopeFilter(
  session: SessionPayload
): Promise<Filter<Criminal>> {
  if (isSuperAdmin(session)) return {};

  const psId = await getScopedPoliceStationId(session);
  if (!psId) return {};

  const visibleAtPs = buildPoliceStationScopeFilter(psId);
  if (isIo(session)) {
    return mergeCriminalFilters(buildIoAssignmentFilter(session.sub), visibleAtPs);
  }

  // PS admin: address records, plus every record that has a case at this thana.
  return visibleAtPs;
}

/** Address thana manages the person. Case thanas can view only. */
export function criminalManagedByPoliceStation(
  criminal: Criminal,
  policeStationId: ObjectId
): boolean {
  const id = policeStationId.toString();
  const matches = (value?: ObjectId) => value?.toString() === id;
  return (
    matches(criminal.permanentAddress?.policeStationId) ||
    matches(criminal.presentAddress?.policeStationId)
  );
}

/** Shown at the address thana and at every thana named on a case. */
export function criminalBelongsToPoliceStation(
  criminal: Criminal,
  policeStationId: ObjectId
): boolean {
  if (criminalManagedByPoliceStation(criminal, policeStationId)) return true;

  const id = policeStationId.toString();
  const matches = (value?: ObjectId) => value?.toString() === id;

  for (const row of criminal.criminalHistory ?? []) {
    if (matches(row.casePoliceStationId)) return true;
    const legacy = row as { policeStationId?: ObjectId };
    if (matches(legacy.policeStationId)) return true;
  }

  return false;
}

export function criminalAssignedToIo(criminal: Criminal, ioId: string): boolean {
  return criminal.assignedIoId?.toString() === ioId;
}

export function buildPoliceStationScopeFilter(
  policeStationId: ObjectId
): Filter<Criminal> {
  return {
    $or: [
      { "permanentAddress.policeStationId": policeStationId },
      { "presentAddress.policeStationId": policeStationId },
      { "criminalHistory.casePoliceStationId": policeStationId },
      { "criminalHistory.policeStationId": policeStationId },
    ],
  };
}

export function mergeCriminalFilters(
  base: Filter<Criminal>,
  extra: Filter<Criminal>
): Filter<Criminal> {
  const baseEmpty = Object.keys(base).length === 0;
  const extraEmpty = Object.keys(extra).length === 0;
  if (baseEmpty) return extra;
  if (extraEmpty) return base;
  return { $and: [base, extra] };
}

export async function assertCriminalAccess(
  session: SessionPayload,
  criminal: Criminal | null
): Promise<void> {
  if (!criminal) {
    throw new AuthError("Not found", 404);
  }

  if (isIo(session)) {
    if (!criminalAssignedToIo(criminal, session.sub)) {
      throw new AuthError("This criminal is not assigned to you", 403);
    }
    const psId = await getScopedPoliceStationId(session);
    if (psId && !criminalBelongsToPoliceStation(criminal, psId)) {
      throw new AuthError("You do not have access to this record", 403);
    }
    return;
  }

  const psId = await getScopedPoliceStationId(session);
  if (!psId) return;

  if (!criminalBelongsToPoliceStation(criminal, psId)) {
    throw new AuthError(
      "This record is not linked to your police station. It is shown at the address thana and at every thana that has a case.",
      403
    );
  }
}

/** IO: assigned criminals only. Admins: modify only records under their PS (superadmin: any). */
export async function assertCriminalMutateAccess(
  session: SessionPayload,
  criminal: Criminal | null
): Promise<void> {
  if (isIo(session)) {
    await assertCriminalAccess(session, criminal);
    return;
  }
  await assertCriminalWriteAccess(session, criminal);
}

/** Edit, delete, verify, upload — address thana only (superadmin: any). */
export async function assertCriminalWriteAccess(
  session: SessionPayload,
  criminal: Criminal | null
): Promise<void> {
  if (!criminal) {
    throw new AuthError("Not found", 404);
  }

  if (isIo(session)) {
    throw new AuthError(
      "Investigation officers have read-only access to criminal records",
      403
    );
  }

  const psId = await getScopedPoliceStationId(session);
  if (!psId) return;

  if (!criminalManagedByPoliceStation(criminal, psId)) {
    throw new AuthError(
      "Only the police station of this person's address can edit this record. Your thana can view it because a case is registered here.",
      403
    );
  }
}

function assignAddressStation(
  addr: CriminalAddress | undefined,
  psId: ObjectId,
  force: boolean
): CriminalAddress {
  const line = addr?.line?.trim() || "—";
  const existing = addr?.policeStationId;
  const keepOtherThana = !force && existing && !existing.equals(psId);
  return {
    line,
    policeStationId: keepOtherThana ? existing : psId,
    ...(addr?.district ? { district: addr.district } : {}),
    state: addr?.state ?? DEFAULT_STATE,
  };
}

/**
 * A thana admin owns the address at their station.
 * Case police stations are left as entered, so each case stays visible at that thana.
 * Transfer passes moveAddresses so both addresses move to the receiving thana.
 */
export function applyScopedAdminWrite(
  parsed: Omit<Criminal, "_id">,
  policeStationId: ObjectId,
  options?: { moveAddresses?: boolean }
): Omit<Criminal, "_id"> {
  const force = options?.moveAddresses === true;
  return {
    ...parsed,
    permanentAddress: assignAddressStation(
      parsed.permanentAddress,
      policeStationId,
      force
    ),
    presentAddress: assignAddressStation(
      parsed.presentAddress,
      policeStationId,
      force
    ),
  };
}

export async function applySessionWriteScope(
  session: SessionPayload,
  parsed: Omit<Criminal, "_id">
): Promise<Omit<Criminal, "_id">> {
  const psId = await getScopedPoliceStationId(session);
  if (!psId) return parsed;
  return applyScopedAdminWrite(parsed, psId);
}
