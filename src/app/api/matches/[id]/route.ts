import { NextRequest } from "next/server";
import { authenticate } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { ok, error, unauthorized, forbidden, serverError } from "@/lib/response";

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = authenticate(req);
    const { id } = await params;

    const match = await queryOne<{ employee_id: string; employer_id: string }>(
      "SELECT employee_id, employer_id FROM matches WHERE id = $1",
      [id]
    );
    if (!match) return error("Match not found", 404);
    if (match.employee_id !== payload.userId && match.employer_id !== payload.userId) {
      return forbidden();
    }

    await query("UPDATE matches SET is_active = false WHERE id = $1", [id]);
    return ok({ message: "Match removed" });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "Unauthorized") return unauthorized();
    console.error(err);
    return serverError();
  }
}
