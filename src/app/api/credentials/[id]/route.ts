import { NextRequest } from "next/server";
import { authenticate } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { ok, error, unauthorized, serverError } from "@/lib/response";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = authenticate(req);
    const { id } = await params;

    const profile = await queryOne<{ id: string }>(
      "SELECT id FROM employee_profiles WHERE user_id = $1",
      [payload.userId]
    );
    if (!profile) return error("Employee profile not found", 404);

    const result = await query(
      "DELETE FROM credentials WHERE id = $1 AND employee_profile_id = $2 RETURNING id",
      [id, profile.id]
    );
    if (!result.length) return error("Credential not found", 404);
    return ok({ message: "Deleted" });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "Unauthorized") return unauthorized();
    console.error(err);
    return serverError();
  }
}
