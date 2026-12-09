import { NextRequest } from "next/server";
import { jsonError, jsonOk, requireAuth } from "@/lib/api";
import { getVerificationDashboard } from "@/lib/verification-dashboard";

export async function GET(request: NextRequest) {
  try {
    const session = await requireAuth(request);
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") ?? "1", 10);
    const limit = parseInt(searchParams.get("limit") ?? "15", 10);
    const data = await getVerificationDashboard(session, {
      track: searchParams.get("track"),
      status: searchParams.get("status"),
      period: searchParams.get("period"),
      page: Number.isFinite(page) ? page : 1,
      limit: Number.isFinite(limit) ? limit : 15,
    });
    return jsonOk(data);
  } catch (error) {
    return jsonError(error);
  }
}
