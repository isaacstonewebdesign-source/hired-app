import { NextRequest } from "next/server";
import { z } from "zod";
import { authenticate } from "@/lib/auth";
import { query } from "@/lib/db";
import { ok, error, unauthorized, serverError } from "@/lib/response";

const schema = z.object({
  notification_ids: z.array(z.string().uuid()).optional(), // if omitted, marks all as read
});

export async function POST(req: NextRequest) {
  try {
    const payload = authenticate(req);
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return error(parsed.error.errors[0].message);

    const { notification_ids } = parsed.data;

    if (notification_ids && notification_ids.length > 0) {
      await query(
        `UPDATE notifications SET is_read = true, read_at = NOW()
         WHERE user_id = $1 AND id = ANY($2::uuid[])`,
        [payload.userId, notification_ids]
      );
    } else {
      await query(
        "UPDATE notifications SET is_read = true, read_at = NOW() WHERE user_id = $1 AND is_read = false",
        [payload.userId]
      );
    }

    return ok({ message: "Notifications marked as read" });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "Unauthorized") return unauthorized();
    console.error(err);
    return serverError();
  }
}
