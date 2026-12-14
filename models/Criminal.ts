import { ObjectId, type Collection, type Filter } from "mongodb";
import { getDb, COLLECTIONS } from "@/lib/db";

export interface CriminalAddress {
  line: string;
  /** Reference to `police_stations` collection — name resolved at read time. */
  policeStationId?: ObjectId;
  district?: string;
  state?: string;
}

export interface CriminalPhotos {
  frontFull?: string;
  leftProfile?: string;
  rightProfile?: string;
  front?: string;
}

export interface CriminalHistoryEntry {
  sNo?: number;
  year?: string;
  crimeType?: string;
  /** Case police station — reference to `police_stations` (name resolved at read time). */
  casePoliceStationId?: ObjectId;
  firNo?: string;
  firDate?: string;
  sectionAct?: string;
}

export interface SocialMediaAccount {
  platform?: string;
  idDetails?: string;
}

export interface JailVisitor {
  name?: string;
  fatherName?: string;
  address?: string;
  mobileNumber?: string;
  idProof?: string;
  idNumber?: string;
  reasonOfVisit?: string;
  vehicle?: string;
  remarks?: string;
}

export interface CriminalVehicle {
  vehicleNumber?: string;
  otherDetails?: string;
  remarks?: string;
}

export interface PhysicalDescription {
  height?: string;
  complexion?: string;
  build?: string;
  identificationMarks?: string;
  deformity?: string;
}

export interface RelatedPerson {
  relation?: string;
  name?: string;
  address?: string;
  mobileNumber?: string;
  aadhaarNumber?: string;
  vehicle?: string;
}

export interface BailerInfo {
  name?: string;
  fatherName?: string;
  address?: string;
  mobileNumber?: string;
  aadhaarNumber?: string;
  propertyDetails?: string;
  firDetails?: string;
}

/** Where the officer was when they verified (read from the device at that moment). */
export interface VerificationLocation {
  latitude: number;
  longitude: number;
  /** Horizontal accuracy in meters, as reported by the device. */
  accuracyMeters?: number;
  /** ISO 8601 time the device produced this fix. */
  capturedAt?: string;
  /** True when the device reported a mock / spoofed location (Android only). */
  mocked?: boolean;
}

export interface VerificationRecord {
  /** ISO 8601 date-time when verification was recorded */
  verifiedAt: string;
  officerName: string;
  officerId?: string;
  remark?: string;
  /** GPS fix taken while verifying. Required for new verifications. */
  location?: VerificationLocation;
  /** Public path of the optional photo taken during this verification. */
  photo?: string;
}

/** @deprecated Use verificationHistory */
export interface VerificationInfo {
  verificationDate?: string;
  verifyingOfficer?: string;
}

export interface Criminal {
  _id?: ObjectId;
  /** Charge-sheeted PID — always required (every record is a Criminal). */
  pid: string;
  /**
   * `criminal` = normal criminal (not Dagi).
   * `dagi` = criminal who is also marked Dagi (subset).
   * Defaults to criminal for legacy documents.
   */
  recordType?: "criminal" | "dagi";
  /** Required when marked as Dagi (subset of Criminal). */
  dagiNumber?: string;
  /** Days between verifications, picked from the admin's list. Empty = use the default. */
  verificationIntervalDays?: number | null;
  /** @deprecated Replaced by verificationIntervalDays; no longer read or written. */
  dagiVerificationFrequencyDays?: number;
  /** Separate physical verification history for Dagi monitoring. */
  dagiVerificationHistory?: VerificationRecord[];
  name: string;
  nameAliases?: string;
  dateOfBirth?: string;
  aadhaarNumber?: string;
  aadhaarVerified?: boolean;
  fatherName?: string;
  fatherNameAliases?: string;
  mobileNumber?: string;
  permanentAddress?: CriminalAddress;
  presentAddress?: CriminalAddress;
  livelihoodMeans?: string;
  livelihoodVerification?: string;
  /** General remark on the record (visible to anyone who can open it). */
  remark?: string;
  photos: CriminalPhotos;
  criminalHistory: CriminalHistoryEntry[];
  vehicles: CriminalVehicle[];
  physicalDescription?: PhysicalDescription;
  closeRelatives: RelatedPerson[];
  gangMembers: RelatedPerson[];
  bailers: BailerInfo[];
  socialMediaAccounts: SocialMediaAccount[];
  jailVisitors: JailVisitor[];
  /** Public path to uploaded confession document (PDF, Word, or scan). */
  confessionDocument?: string;
  /** @deprecated Replaced by confessionDocument — legacy free-text or path. */
  confessionStatement?: string;
  /** Current status of the criminal record (active, absconding, arrested, etc.). */
  criminalStatus?: string;
  verificationHistory?: VerificationRecord[];
  /** @deprecated Migrated to verificationHistory */
  verification?: VerificationInfo;
  /** Assigned investigation officer (`admins` with role `io`). */
  assignedIoId?: ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
  createdBy?: string;
}

export type CriminalInput = Omit<
  Criminal,
  "_id" | "createdAt" | "updatedAt" | "createdBy"
>;

export async function getCriminalCollection(): Promise<Collection<Criminal>> {
  const db = await getDb();
  return db.collection<Criminal>(COLLECTIONS.criminals);
}

export const CriminalModel = {
  async findMany(
    filter: Filter<Criminal> = {},
    options: { skip?: number; limit?: number } = {}
  ) {
    let query = (await getCriminalCollection())
      .find(filter)
      .sort({ createdAt: -1, pid: 1 });
    if (options.skip) query = query.skip(options.skip);
    if (options.limit) query = query.limit(options.limit);
    return query.toArray();
  },

  async count(filter: Filter<Criminal> = {}) {
    return (await getCriminalCollection()).countDocuments(filter);
  },

  async findById(id: string) {
    return (await getCriminalCollection()).findOne({ _id: new ObjectId(id) });
  },

  async findByPid(pid: string) {
    return (await getCriminalCollection()).findOne({ pid });
  },

  async findByDagiNumber(dagiNumber: string) {
    return (await getCriminalCollection()).findOne({ dagiNumber });
  },

  async findByStorageKey(key: string) {
    const trimmed = key.trim();
    if (!trimmed) return null;
    const col = await getCriminalCollection();
    return col.findOne({
      $or: [{ pid: trimmed }, { dagiNumber: trimmed }],
    });
  },

  async create(data: Criminal) {
    const result = await (await getCriminalCollection()).insertOne(data);
    return (await getCriminalCollection()).findOne({ _id: result.insertedId });
  },

  async update(id: string, update: Partial<Criminal>) {
    return (await getCriminalCollection()).findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: update },
      { returnDocument: "after" }
    );
  },

  async delete(id: string) {
    return (await getCriminalCollection()).deleteOne({ _id: new ObjectId(id) });
  },
};
