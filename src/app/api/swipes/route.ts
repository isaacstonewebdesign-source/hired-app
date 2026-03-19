import { NextRequest } from "next/server";
import { z } from "zod";
import { authenticate } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { ok, error, unauthorized, serverError } from "@/lib/response";

const schema = z.object({
  swiped_id: z.string().uuid(),
  direction: z.enum(["like", "pass", "super_like"]),
});

export async function POST(req: NextRequest) {
  try {
    const payload = authenticate(req);
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return error(parsed.error.errors[0].message);

    const { swiped_id, direction } = parsed.data;

    if (swiped_id === payload.userId) return error("Cannot swipe on yourself");

    // Record the swipe
    const [swipe] = await query(
      `INSERT INTO swipes (swiper_id, swiped_id, direction)
       VALUES ($1, $2, $3)
       ON CONFLICT (swiper_id, swiped_id) DO UPDATE SET direction = EXCLUDED.direction, created_at = NOW()
       RETURNING *`,
      [payload.userId, swiped_id, direction]
    );

    let match = null;

    // Check for mutual like → create match
    if (direction === "like" || direction === "super_like") {
      const mutual = await queryOne(
        "SELECT id FROM swipes WHERE swiper_id = $1 AND swiped_id = $2 AND direction IN ('like', 'super_like')",
        [swiped_id, payload.userId]
      );

      if (mutual) {
        // Determine who is employee and who is employer
        const swiper = await queryOne<{ role: string }>(
          "SELECT role FROM users WHERE id = $1",
          [payload.userId]
        );
        const swiped = await queryOne<{ role: string }>(
          "SELECT role FROM users WHERE id = $1",
          [swiped_id]
        );

        if (swiper && swiped && swiper.role !== swiped.role) {
          const employee_id = swiper.role === "employee" ? payload.userId : swiped_id;
          const employer_id = swiper.role === "employer" ? payload.userId : swiped_id;

          const [newMatch] = await query(
            `INSERT INTO matches (employee_id, employer_id)
             VALUES ($1, $2)
             ON CONFLICT (employee_id, employer_id) DO UPDATE SET is_active = true
             RETURNING *`,
            [employee_id, employer_id]
          );

          // Create conversation for the match
          await query(
            `INSERT INTO conversations (match_id) VALUES ($1) ON CONFLICT (match_id) DO NOTHING`,
            [newMatch.id]
          );

          // Notify both parties
          await query(
            `INSERT INTO notifications (user_id, type, title, body, metadata)
             VALUES ($1, 'match', 'New Match!', 'You have a new match. Start the conversation!', $2),
                    ($3, 'match', 'New Match!', 'You have a new match. Start the conversation!', $4)`,
            [
              employee_id, JSON.stringify({ match_id: newMatch.id }),
              employer_id, JSON.stringify({ match_id: newMatch.id }),
            ]
          );

          match = newMatch;
        }
      }
    }

    return ok({ swipe, match, is_match: !!match });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "Unauthorized") return unauthorized();
    console.error(err);
    return serverError();
  }
}

export async function GET(req: NextRequest) {
  try {
    const payload = authenticate(req);
    const { searchParams } = new URL(req.url);
    const direction = searchParams.get("direction");

    let sql = "SELECT s.*, u.email FROM swipes s JOIN users u ON u.id = s.swiped_id WHERE s.swiper_id = $1";
    const params: unknown[] = [payload.userId];
    if (direction) {
      params.push(direction);
      sql += ` AND s.direction = $${params.length}`;
    }
    sql += " ORDER BY s.created_at DESC";

    const swipes = await query(sql, params);
    return ok(swipes);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "Unauthorized") return unauthorized();
    console.error(err);
    return serverError();
  }
}
