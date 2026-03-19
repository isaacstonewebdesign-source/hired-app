import { NextRequest } from "next/server";
import { authenticate } from "@/lib/auth";
import { query } from "@/lib/db";
import { ok, unauthorized, serverError } from "@/lib/response";

export async function GET(req: NextRequest) {
  try {
    const payload = authenticate(req);
    const { searchParams } = new URL(req.url);
    const unread_only = searchParams.get("unread_only") === "true";
    const limit = Math.min(parseInt(searchParams.get("limit") ?? "30"), 100);

    let sql = `
      SELECT * FROM notifications
      WHERE user_id = $1
    `;
    const params: unknown[] = [payload.userId];

    if (unread_only) {
      sql += " AND is_read = false";
    }

    sql += ` ORDER BY created_at DESC LIMIT $${params.length + 1}`;
    params.push(limit);

    const notifications = await query(sql, params);

    // Count unread
    const [{ count }] = await query<{ count: string }>(
      "SELECT COUNT(*) AS count FROM notifications WHERE user_id = $1 AND is_read = false",
      [payload.userId]
    );

    return ok({ notifications, unread_count: parseInt(count) });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "Unauthorized") return unauthorized();
    console.error(err);
    return serverError();
  }
}
