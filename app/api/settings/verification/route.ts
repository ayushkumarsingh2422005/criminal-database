import { NextRequest } from "next/server";
import { requireAuth, jsonError, jsonOk } from "@/lib/api";
import { AuthError } from "@/lib/auth";
import { AppSettingsModel } from "@/models/AppSettings";
import { isSuperAdmin } from "@/lib/admin-scope";
import {
  normalizeIntervalList,
  parseIntervalDays,
} from "@/lib/verification-intervals";

function payload(settings: Awaited<ReturnType<typeof AppSettingsModel.get>>) {
  return {
    /** Default interval (kept under this name for the phone app). */
    verificationFrequencyDays: settings.verificationFrequencyDays,
    defaultDays: settings.verificationFrequencyDays,
    intervals: settings.verificationIntervals ?? [],
  };
}

export async function GET(request: NextRequest) {
  try {
    await requireAuth(request);
    return jsonOk(payload(await AppSettingsModel.get()));
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await requireAuth(request);
    if (!isSuperAdmin(session)) {
      throw new AuthError("Superadmin only", 403);
    }

    const body = (await request.json()) as {
      defaultDays?: number;
      verificationFrequencyDays?: number;
      intervals?: number[];
    };
    const current = await AppSettingsModel.get();

    const requestedDefault = body.defaultDays ?? body.verificationFrequencyDays;
    const defaultDays =
      requestedDefault == null
        ? current.verificationFrequencyDays
        : parseIntervalDays(requestedDefault);
    if (!defaultDays) {
      return jsonOk({ error: "Default interval must be between 1 and 365 days" }, 400);
    }

    const intervals = Array.isArray(body.intervals)
      ? body.intervals
      : (current.verificationIntervals ?? []);
    if (Array.isArray(body.intervals) && body.intervals.length === 0) {
      return jsonOk({ error: "Add at least one interval" }, 400);
    }

    const settings = await AppSettingsModel.setVerificationConfig(
      { defaultDays, intervals: normalizeIntervalList(intervals, defaultDays) },
      session.sub
    );
    return jsonOk(payload(settings));
  } catch (error) {
    return jsonError(error);
  }
}
