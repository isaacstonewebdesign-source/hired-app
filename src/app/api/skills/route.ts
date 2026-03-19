import { NextRequest } from "next/server";
import { z } from "zod";
import { authenticate } from "@/lib/auth";
import { query } from "@/lib/db";
import { ok, created, error, unauthorized, serverError } from "@/lib/response";

const schema = z.object({
  name: z.string().min(1),
  category: z.string().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("q");
    const category = searchParams.get("category");

    let sql = "SELECT id, name, category FROM skills WHERE 1=1";
    const params: unknown[] = [];

    if (search) {
      params.push(`%${search}%`);
      sql += ` AND name ILIKE $${params.length}`;
    }
    if (category) {
      params.push(category);
      sql += ` AND category = $${params.length}`;
    }
    sql += " ORDER BY name LIMIT 50";

    const skills = await query(sql, params);
    return ok(skills);
  } catch (err) {
    console.error(err);
    return serverError();
  }
}

export async function POST(req: NextRequest) {
  try {
    authenticate(req);
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return error(parsed.error.errors[0].message);

    const [skill] = await query(
      `INSERT INTO skills (name, category) VALUES ($1, $2)
       ON CONFLICT (name) DO UPDATE SET category = EXCLUDED.category
       RETURNING *`,
      [parsed.data.name, parsed.data.category ?? null]
    );
    return created(skill);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "Unauthorized") return unauthorized();
    console.error(err);
    return serverError();
  }
}
