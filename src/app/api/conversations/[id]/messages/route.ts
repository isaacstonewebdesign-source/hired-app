import { NextRequest } from "next/server";
import { z } from "zod";
import { authenticate } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { ok, created, error, unauthorized, forbidden, serverError } from "@/lib/response";

const schema = z.object({
  content: z.string().min(1).max(5000),
});

async function assertAccess(userId: string, conversationId: string) {
  const conv = await queryOne<{ id: string; employee_id: string; employer_id: string }>(
    `SELECT c.id, m.employee_id, m.employer_id
     FROM conversations c JOIN matches m ON m.id = c.match_id
     WHERE c.id = $1`,
    [conversationId]
  );
  if (!conv) return null;
  if (conv.employee_id !== userId && conv.employer_id !== userId) return null;
  return conv;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = authenticate(req);
    const { id } = await params;

    const conv = await assertAccess(payload.userId, id);
    if (!conv) return error("Conversation not found or access denied", 404);

    const { searchParams } = new URL(req.url);
    const limit = Math.min(parseInt(searchParams.get("limit") ?? "50"), 100);
    const before = searchParams.get("before"); // cursor-based pagination

    let sql = `
      SELECT msg.*, u.avatar_url AS sender_avatar
      FROM messages msg
      JOIN users u ON u.id = msg.sender_id
      WHERE msg.conversation_id = $1
    `;
    const queryParams: unknown[] = [id];

    if (before) {
      queryParams.push(before);
      sql += ` AND msg.created_at < $${queryParams.length}`;
    }

    sql += ` ORDER BY msg.created_at DESC LIMIT $${queryParams.length + 1}`;
    queryParams.push(limit);

    // Mark incoming messages as read before fetching so response reflects current state
    await query(
      `UPDATE messages SET is_read = true, read_at = NOW()
       WHERE conversation_id = $1 AND sender_id != $2 AND is_read = false`,
      [id, payload.userId]
    );

    const messages = await query(sql, queryParams);

    return ok(messages.reverse());
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "Unauthorized") return unauthorized();
    console.error(err);
    return serverError();
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const payload = authenticate(req);
    const { id } = await params;

    const conv = await assertAccess(payload.userId, id);
    if (!conv) return forbidden("Conversation not found or access denied");

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return error(parsed.error.errors[0].message);

    const [message] = await query(
      `INSERT INTO messages (conversation_id, sender_id, content)
       VALUES ($1, $2, $3) RETURNING *`,
      [id, payload.userId, parsed.data.content]
    );

    // Update conversation last_message_at
    await query(
      "UPDATE conversations SET last_message_at = NOW() WHERE id = $1",
      [id]
    );

    // Notify the other party
    const otherUserId = conv.employee_id === payload.userId ? conv.employer_id : conv.employee_id;
    await query(
      `INSERT INTO notifications (user_id, type, title, body, metadata)
       VALUES ($1, 'message', 'New message', $2, $3)`,
      [
        otherUserId,
        parsed.data.content.slice(0, 100),
        JSON.stringify({ conversation_id: id, message_id: message.id }),
      ]
    );

    return created(message);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "Unauthorized") return unauthorized();
    console.error(err);
    return serverError();
  }
}
