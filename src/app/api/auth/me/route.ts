import { NextRequest } from "next/server";
import { authenticate } from "@/lib/auth";
import { queryOne } from "@/lib/db";
import { ok, unauthorized, serverError } from "@/lib/response";

export async function GET(req: NextRequest) {
  try {
    const payload = authenticate(req);
    const user = await queryOne(
      "SELECT id, email, role, phone, avatar_url, is_verified, is_active, created_at FROM users WHERE id = $1",
      [payload.userId]
    );
    if (!user) return unauthorized();
    return ok(user);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "Unauthorized") return unauthorized();
    console.error(err);
    return serverError();
  }
}
