import { type Collection } from "mongodb";
import { getDb, COLLECTIONS } from "@/lib/db";
import {
  DEFAULT_VERIFICATION_DEFAULT_DAYS,
  DEFAULT_VERIFICATION_INTERVALS,
  normalizeIntervalList,
} from "@/lib/verification-intervals";

export const SETTINGS_DOC_ID = "global";

export interface AppSettings {
  _id: string;
  /** Default verification interval (days) for records that have none of their own. */
  verificationFrequencyDays: number;
  /** Intervals (days) the admin allows when adding or editing a record. */
  verificationIntervals?: number[];
  updatedAt: Date;
  updatedBy?: string;
}

export const DEFAULT_VERIFICATION_FREQUENCY_DAYS = DEFAULT_VERIFICATION_DEFAULT_DAYS;

export async function getAppSettingsCollection(): Promise<Collection<AppSettings>> {
  const db = await getDb();
  return db.collection<AppSettings>(COLLECTIONS.appSettings);
}

export const AppSettingsModel = {
  async get(): Promise<AppSettings> {
    const col = await getAppSettingsCollection();
    const doc = await col.findOne({ _id: SETTINGS_DOC_ID });
    if (doc) {
      // Older settings documents have no interval list yet.
      return {
        ...doc,
        verificationIntervals: normalizeIntervalList(
          doc.verificationIntervals ?? DEFAULT_VERIFICATION_INTERVALS,
          doc.verificationFrequencyDays
        ),
      };
    }
    const now = new Date();
    const defaults: AppSettings = {
      _id: SETTINGS_DOC_ID,
      verificationFrequencyDays: DEFAULT_VERIFICATION_FREQUENCY_DAYS,
      verificationIntervals: [...DEFAULT_VERIFICATION_INTERVALS],
      updatedAt: now,
    };
    await col.insertOne(defaults);
    return defaults;
  },

  async setVerificationConfig(
    config: { defaultDays: number; intervals: number[] },
    updatedBy: string
  ) {
    const col = await getAppSettingsCollection();
    const now = new Date();
    await col.updateOne(
      { _id: SETTINGS_DOC_ID },
      {
        $set: {
          verificationFrequencyDays: config.defaultDays,
          verificationIntervals: normalizeIntervalList(config.intervals, config.defaultDays),
          updatedAt: now,
          updatedBy,
        },
        $setOnInsert: { _id: SETTINGS_DOC_ID },
      },
      { upsert: true }
    );
    return this.get();
  },
};
