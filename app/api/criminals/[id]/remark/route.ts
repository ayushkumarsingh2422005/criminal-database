import { NextRequest } from "next/server";
import { ObjectId } from "mongodb";
import { requireAuth, jsonError, jsonOk } from "@/lib/api";
import { CriminalModel, getCriminalCollection } from "@/models/Criminal";
import { toCriminalRecord } from "@/lib/criminal-mapper";
import { enrichCriminalsFromDocs } from "@/lib/police-station-ref";
import { enrichCriminalRecord } from "@/lib/enrich-criminal-records";
import { assertCriminalMutateAccess } from "@/lib/admin-scope";

/** Update only the record remark (same access as verify: address thana, IO, superadmin). */
export async function PATCH(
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

    const body = (await request.json().catch(() => ({}))) as { remark?: string };
    const remark = body.remark ? String(body.remark).trim() : "";

    const col = await getCriminalCollection();
    const result = await col.findOneAndUpdate(
      { _id: new ObjectId(id) },
      remark
        ? { $set: { remark, updatedAt: new Date() } }
        : { $unset: { remark: "" }, $set: { updatedAt: new Date() } },
      { returnDocument: "after" }
    );

    if (!result) {
      return jsonOk({ error: "Not found" }, 404);
    }

    const [base] = await enrichCriminalsFromDocs([result], toCriminalRecord);
    return jsonOk(await enrichCriminalRecord(base));
  } catch (error) {
    return jsonError(error);
  }
}
