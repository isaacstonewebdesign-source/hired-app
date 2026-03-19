import { NextRequest } from "next/server";
import { authenticate } from "@/lib/auth";
import { query } from "@/lib/db";
import { ok, unauthorized, serverError } from "@/lib/response";

export async function GET(req: NextRequest) {
  try {
    const payload = authenticate(req);

    const matches = await query(
      `SELECT
        m.id,
        m.matched_at,
        m.is_active,
        -- Employee info
        eu.id AS employee_user_id,
        eu.avatar_url AS employee_avatar,
        ep.first_name,
        ep.last_name,
        ep.headline,
        -- Employer info
        oru.id AS employer_user_id,
        oru.avatar_url AS employer_avatar,
        orp.company_name,
        orp.industry,
        -- Conversation
        c.id AS conversation_id,
        c.last_message_at
       FROM matches m
       JOIN users eu ON eu.id = m.employee_id
       JOIN users oru ON oru.id = m.employer_id
       LEFT JOIN employee_profiles ep ON ep.user_id = m.employee_id
       LEFT JOIN employer_profiles orp ON orp.user_id = m.employer_id
       LEFT JOIN conversations c ON c.match_id = m.id
       WHERE (m.employee_id = $1 OR m.employer_id = $1)
         AND m.is_active = true
       ORDER BY c.last_message_at DESC NULLS LAST, m.matched_at DESC`,
      [payload.userId]
    );

    return ok(matches);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "Unauthorized") return unauthorized();
    console.error(err);
    return serverError();
  }
}
