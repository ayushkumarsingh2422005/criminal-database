import type {
  Criminal,
  CriminalAddress,
  CriminalPhotos,
  CriminalVehicle,
  PhysicalDescription,
  RelatedPerson,
  BailerInfo,
  SocialMediaAccount,
  JailVisitor,
  VerificationRecord,
} from "@/models/Criminal";
import { withExtendedDefaults, emptyPhysical } from "./criminal-defaults";
import {
  parseAddressInput,
  parseHistoryInput,
} from "./police-station-ref";
import {
  parseAssignedIoId,
  resolveIoPoliceStationId,
} from "./io-assignment";
import type { CriminalVerificationMeta } from "@/lib/criminal-verification-types";
import { resolveConfessionDocumentPath } from "@/lib/confession-document";
import { normalizeCriminalStatus } from "@/lib/criminal-status";
import {
  normalizeDagiVerificationFrequencyDays,
  normalizeRecordType,
} from "@/lib/record-type";
import { sortVerificationHistory } from "@/lib/verification-shared";

export type CriminalHistoryRecord = {
  sNo?: number;
  year?: string;
  crimeType?: string;
  casePoliceStationId?: string;
  /** Resolved from master list at read time */
  casePoliceStation?: string;
  firNo?: string;
  firDate?: string;
  sectionAct?: string;
};

interface CriminalRecordBase {
  id: string;
  pid: string;
  dagiNumber?: string;
  recordType: "criminal" | "dagi";
  dagiVerificationFrequencyDays?: number;
  dagiVerificationHistory?: VerificationRecord[];
  name: string;
  nameAliases?: string;
  dateOfBirth?: string;
  aadhaarNumber?: string;
  aadhaarVerified?: boolean;
  fatherName?: string;
  fatherNameAliases?: string;
  mobileNumber?: string;
  permanentAddress?: {
    line: string;
    policeStationId?: string;
    thana?: string;
    district?: string;
    state?: string;
  };
  presentAddress?: {
    line: string;
    policeStationId?: string;
    thana?: string;
    district?: string;
    state?: string;
  };
  livelihoodMeans?: string;
  livelihoodVerification?: string;
  remark?: string;
  photos: CriminalPhotos;
  criminalHistory: CriminalHistoryRecord[];
  vehicles: CriminalVehicle[];
  physicalDescription: PhysicalDescription;
  closeRelatives: RelatedPerson[];
  gangMembers: RelatedPerson[];
  bailers: BailerInfo[];
  socialMediaAccounts: SocialMediaAccount[];
  jailVisitors: JailVisitor[];
  confessionDocument?: string;
  criminalStatus: string;
  verificationHistory: VerificationRecord[];
  assignedIoId?: string;
  assignedIoName?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export type CriminalRecord = CriminalRecordBase & CriminalVerificationMeta;

function arr<T>(v: unknown): T[] {
  return Array.isArray(v) ? (v as T[]) : [];
}

function mapAddress(addr?: CriminalAddress): CriminalRecord["permanentAddress"] {
  if (!addr) return undefined;
  const id = addr.policeStationId?.toString();
  return {
    line: addr.line,
    ...(id ? { policeStationId: id } : {}),
    ...(addr.district ? { district: addr.district } : {}),
    ...(addr.state ? { state: addr.state } : {}),
  };
}

function mapHistory(
  rows: Criminal["criminalHistory"]
): CriminalHistoryRecord[] {
  return (rows ?? []).map((row) => {
    const id = row.casePoliceStationId?.toString();
    return {
      sNo: row.sNo,
      year: row.year,
      crimeType: row.crimeType,
      ...(id ? { casePoliceStationId: id } : {}),
      firNo: row.firNo,
      firDate: row.firDate,
      sectionAct: row.sectionAct,
    };
  });
}

export function normalizeCriminal(doc: Record<string, unknown>): Criminal {
  const base = doc as unknown as Criminal;
  const ext = withExtendedDefaults(base);
  return {
    ...(base as Criminal),
    photos: base.photos ?? {},
    ...ext,
  };
}

export function toCriminalRecord(c: Criminal): CriminalRecord {
  const n = normalizeCriminal(c as unknown as Record<string, unknown>);
  return {
    id: c._id!.toString(),
    pid: n.pid ?? "",
    dagiNumber: n.dagiNumber,
    recordType: normalizeRecordType(n.recordType),
    dagiVerificationFrequencyDays: n.dagiVerificationFrequencyDays,
    dagiVerificationHistory: sortVerificationHistory(
      n.dagiVerificationHistory ?? []
    ),
    name: n.name,
    nameAliases: n.nameAliases,
    dateOfBirth: n.dateOfBirth,
    aadhaarNumber: n.aadhaarNumber,
    aadhaarVerified: n.aadhaarVerified,
    fatherName: n.fatherName,
    fatherNameAliases: n.fatherNameAliases,
    mobileNumber: n.mobileNumber,
    permanentAddress: mapAddress(n.permanentAddress),
    presentAddress: mapAddress(n.presentAddress),
    livelihoodMeans: n.livelihoodMeans,
    livelihoodVerification: n.livelihoodVerification,
    remark: n.remark,
    photos: n.photos ?? {},
    criminalHistory: mapHistory(n.criminalHistory),
    vehicles: n.vehicles,
    physicalDescription: n.physicalDescription ?? emptyPhysical(),
    closeRelatives: n.closeRelatives,
    gangMembers: n.gangMembers,
    bailers: n.bailers,
    socialMediaAccounts: n.socialMediaAccounts ?? [],
    jailVisitors: n.jailVisitors ?? [],
    confessionDocument: resolveConfessionDocumentPath(n),
    criminalStatus: normalizeCriminalStatus(n.criminalStatus),
    verificationHistory: n.verificationHistory ?? [],
    assignedIoId: c.assignedIoId?.toString(),
    createdAt: n.createdAt,
    updatedAt: n.updatedAt,
  };
}

export async function parseCriminalBody(
  body: Record<string, unknown>
): Promise<Omit<Criminal, "_id">> {
  const photos = (body.photos as CriminalPhotos) ?? {};
  const permanentAddress = await parseAddressInput(
    body.permanentAddress,
    "permanent address"
  );
  const presentAddress = await parseAddressInput(body.presentAddress, "present address");
  const psForIo = await resolveIoPoliceStationId(
    permanentAddress?.policeStationId?.toString(),
    presentAddress?.policeStationId?.toString()
  );
  const assignedIoId = await parseAssignedIoId(body.assignedIoId, psForIo);

  const ext = withExtendedDefaults({
    criminalHistory: await parseHistoryInput(body.criminalHistory),
    vehicles: arr(body.vehicles),
    physicalDescription:
      (body.physicalDescription as PhysicalDescription) ?? emptyPhysical(),
    closeRelatives: arr(body.closeRelatives),
    gangMembers: arr(body.gangMembers),
    bailers: arr(body.bailers),
    socialMediaAccounts: arr(body.socialMediaAccounts),
    jailVisitors: arr(body.jailVisitors),
    confessionDocument: body.confessionDocument
      ? String(body.confessionDocument).trim()
      : "",
  });

  return {
    pid: String(body.pid ?? "").trim(),
    dagiNumber: body.dagiNumber ? String(body.dagiNumber).trim() : undefined,
    recordType: normalizeRecordType(
      body.recordType ? String(body.recordType) : undefined
    ),
    dagiVerificationFrequencyDays:
      body.dagiVerificationFrequencyDays != null &&
      body.dagiVerificationFrequencyDays !== ""
        ? normalizeDagiVerificationFrequencyDays(body.dagiVerificationFrequencyDays)
        : undefined,
    dagiVerificationHistory: Array.isArray(body.dagiVerificationHistory)
      ? sortVerificationHistory(
          body.dagiVerificationHistory as VerificationRecord[]
        )
      : undefined,
    name: String(body.name ?? "").trim(),
    criminalStatus: normalizeCriminalStatus(
      body.criminalStatus ? String(body.criminalStatus) : undefined
    ),
    nameAliases: body.nameAliases ? String(body.nameAliases).trim() : undefined,
    dateOfBirth: body.dateOfBirth ? String(body.dateOfBirth).trim() : undefined,
    aadhaarNumber: body.aadhaarNumber
      ? String(body.aadhaarNumber).trim()
      : undefined,
    aadhaarVerified: Boolean(body.aadhaarVerified),
    fatherName: body.fatherName ? String(body.fatherName).trim() : undefined,
    fatherNameAliases: body.fatherNameAliases
      ? String(body.fatherNameAliases).trim()
      : undefined,
    mobileNumber: body.mobileNumber ? String(body.mobileNumber).trim() : undefined,
    permanentAddress,
    presentAddress,
    ...(assignedIoId ? { assignedIoId } : {}),
    livelihoodMeans: body.livelihoodMeans
      ? String(body.livelihoodMeans).trim()
      : undefined,
    livelihoodVerification: body.livelihoodVerification
      ? String(body.livelihoodVerification).trim()
      : undefined,
    remark: body.remark ? String(body.remark).trim() : undefined,
    photos: {
      frontFull: photos.frontFull || undefined,
      leftProfile: photos.leftProfile || undefined,
      rightProfile: photos.rightProfile || undefined,
      front: photos.front || undefined,
    },
    ...ext,
  };
}
