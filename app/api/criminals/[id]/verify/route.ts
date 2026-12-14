import { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { requireAuth, jsonError, jsonOk } from "@/lib/api";
import { CriminalModel, getCriminalCollection, type VerificationRecord } from "@/models/Criminal";
import { toCriminalRecord } from "@/lib/criminal-mapper";
import { enrichCriminalsFromDocs } from "@/lib/police-station-ref";
import { enrichCriminalRecord } from "@/lib/enrich-criminal-records";
import { assertCriminalMutateAccess } from "@/lib/admin-scope";
import { AuthError } from "@/lib/auth";
import { parseVerificationLocation, parseVerifiedAtFromClient } from "@/lib/verification";

const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
const PHOTO_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];
/** A GPS fix older than this is refused so an old location cannot be reused. */
const MAX_LOCATION_AGE_MS = 10 * 60 * 1000;
const MAX_LOCATION_FUTURE_MS = 5 * 60 * 1000;

type VerifyInput = {
  verifiedAt?: unknown;
  remark?: unknown;
  location?: unknown;
  photo?: File | null;
};

async function readInput(request: NextRequest): Promise<VerifyInput> {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const file = form.get("photo");
    return {
      verifiedAt: form.get("verifiedAt") ?? undefined,
      remark: form.get("remark") ?? undefined,
      location: {
        latitude: form.get("latitude"),
        longitude: form.get("longitude"),
        accuracyMeters: form.get("accuracyMeters"),
        capturedAt: form.get("locationCapturedAt"),
        mocked: form.get("mocked"),
      },
      photo: file instanceof File && file.size > 0 ? file : null,
    };
  }
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  return {
    verifiedAt: body.verifiedAt,
    remark: body.remark,
    location: body.location,
    photo: null,
  };
}

function fail(message: string): never {
  throw new AuthError(message, 400);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth(request);
    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return jsonOk({ error: "Invalid ID" }, 400);
    }

    const existing = await CriminalModel.findById(id);
    await assertCriminalMutateAccess(session, existing);

    const input = await readInput(request);

    const location = parseVerificationLocation(input.location);
    if (!location) {
      fail("Location is required to verify. Turn on GPS and try again.");
    }
    if (location.capturedAt) {
      const age = Date.now() - new Date(location.capturedAt).getTime();
      if (age > MAX_LOCATION_AGE_MS) {
        fail("The location is too old. Refresh your location and try again.");
      }
      if (age < -MAX_LOCATION_FUTURE_MS) {
        fail("The location time is invalid. Check your device clock and try again.");
      }
    }

    let verifiedAt: string;
    try {
      verifiedAt = parseVerifiedAtFromClient(input.verifiedAt);
    } catch (err) {
      fail(err instanceof Error ? err.message : "Invalid verification date/time");
    }

    const remark = input.remark ? String(input.remark).trim() : undefined;

    let photoPath: string | undefined;
    if (input.photo) {
      const file = input.photo;
      if (file.size > MAX_PHOTO_BYTES) {
        fail("Photo is too large (max 10 MB).");
      }
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (!PHOTO_EXTENSIONS.includes(ext) || !file.type.startsWith("image/")) {
        fail("Only JPG, PNG or WEBP photos are allowed.");
      }
      const dir = path.join(process.cwd(), "public", "criminals", "verifications", id);
      await mkdir(dir, { recursive: true });
      const filename = `${Date.now()}.${ext}`;
      await writeFile(path.join(dir, filename), Buffer.from(await file.arrayBuffer()));
      photoPath = `/criminals/verifications/${id}/${filename}`;
    }

    const record: VerificationRecord = {
      verifiedAt,
      officerName: session.name,
      officerId: session.sub,
      ...(remark ? { remark } : {}),
      location,
      ...(photoPath ? { photo: photoPath } : {}),
    };

    const col = await getCriminalCollection();
    const result = await col.findOneAndUpdate(
      { _id: new ObjectId(id) },
      {
        $push: { verificationHistory: record },
        $set: { updatedAt: new Date() },
      },
      { returnDocument: "after" }
    );

    if (!result) {
      return jsonOk({ error: "Not found" }, 404);
    }

    const [base] = await enrichCriminalsFromDocs([result], toCriminalRecord);
    const enriched = await enrichCriminalRecord(base);
    return jsonOk(enriched);
  } catch (error) {
    return jsonError(error);
  }
}
