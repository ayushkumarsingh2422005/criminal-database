import { NextRequest } from "next/server";
import { requireAuth, jsonError, jsonOk } from "@/lib/api";
import { getDashboardBlock, isDashboardBlock } from "@/lib/dashboard-stats";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ block: string }> }
) {
  try {
    const session = await requireAuth(request);
    const { block } = await params;
    if (!isDashboardBlock(block)) {
      return jsonOk({ error: "Unknown dashboard block" }, 404);
    }
    const data = await getDashboardBlock(
      session,
      block,
      new URL(request.url).searchParams
    );
    return jsonOk(data);
  } catch (error) {
    return jsonError(error);
  }
}
