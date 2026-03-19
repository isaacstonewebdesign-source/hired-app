import { NextRequest } from "next/server";
import { authenticate } from "@/lib/auth";
import { query } from "@/lib/db";
import { ok, unauthorized, serverError } from "@/lib/response";

export async function GET(req: NextRequest) {
  try {
    const payload = authenticate(req);

    const conversations = await query(
      `SELECT
        c.id,
        c.created_at,
        c.last_message_at,
        m.id AS match_id,
        -- the other party
        CASE
          WHEN m.employee_id = $1 THEN m.employer_id
          ELSE m.employee_id
        END AS other_user_id,
        CASE
          WHEN m.employee_id = $1 THEN orp.company_name
          ELSE ep.first_name || ' ' || ep.last_name
        END AS other_name,
        CASE
          WHEN m.employee_id = $1 THEN oru.avatar_url
          ELSE eu.avatar_url
        END AS other_avatar,
        -- last message preview
        lm.content AS last_message,
        lm.sender_id AS last_sender_id,
        (SELECT COUNT(*) FROM messages msg WHERE msg.conversation_id = c.id AND msg.is_read = false AND msg.sender_id != $1) AS unread_count
       FROM conversations c
       JOIN matches m ON m.id = c.match_id
       JOIN users eu ON eu.id = m.employee_id
       JOIN users oru ON oru.id = m.employer_id
       LEFT JOIN employee_profiles ep ON ep.user_id = m.employee_id
       LEFT JOIN employer_profiles orp ON orp.user_id = m.employer_id
       LEFT JOIN LATERAL (
         SELECT content, sender_id FROM messages
         WHERE conversation_id = c.id
         ORDER BY created_at DESC LIMIT 1
       ) lm ON true
       WHERE (m.employee_id = $1 OR m.employer_id = $1) AND m.is_active = true
       ORDER BY c.last_message_at DESC NULLS LAST`,
      [payload.userId]
    );

    return ok(conversations);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "Unauthorized") return unauthorized();
    console.error(err);
    return serverError();
  }
}
