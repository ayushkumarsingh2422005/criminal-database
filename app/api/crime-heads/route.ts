import { NextRequest } from "next/server";
import { jsonError, jsonOk, requireAuth } from "@/lib/api";
import { CRIME_HEADS } from "@/lib/crime-heads";

export async function GET(request: NextRequest) {
  try {
    await requireAuth(request);
    return jsonOk(
      CRIME_HEADS.map((head) => ({
        id: head.id,
        en: head.en,
        hi: head.hi,
      }))
    );
  } catch (error) {
    return jsonError(error);
  }
}
