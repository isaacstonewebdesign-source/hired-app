import { NextRequest } from "next/server";
import { z } from "zod";
import { authenticate } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { ok, created, error, unauthorized, serverError } from "@/lib/response";

const schema = z.object({
  type: z.enum(["degree", "certification", "bootcamp", "course", "award", "other"]),
  title: z.string().min(1),
  institution: z.string().optional(),
  issued_date: z.string().optional(),
  expiry_date: z.string().optional(),
  credential_url: z.string().url().optional(),
  description: z.string().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const payload = authenticate(req);
    const profile = await queryOne<{ id: string }>(
      "SELECT id FROM employee_profiles WHERE user_id = $1",
      [payload.userId]
    );
    if (!profile) return error("Employee profile not found", 404);

    const credentials = await query(
      "SELECT * FROM credentials WHERE employee_profile_id = $1 ORDER BY issued_date DESC NULLS LAST",
      [profile.id]
    );
    return ok(credentials);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "Unauthorized") return unauthorized();
    console.error(err);
    return serverError();
  }
}

export async function POST(req: NextRequest) {
  try {
    const payload = authenticate(req);
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return error(parsed.error.errors[0].message);

    const profile = await queryOne<{ id: string }>(
      "SELECT id FROM employee_profiles WHERE user_id = $1",
      [payload.userId]
    );
    if (!profile) return error("Employee profile not found", 404);

    const d = parsed.data;
    const [credential] = await query(
      `INSERT INTO credentials (employee_profile_id, type, title, institution, issued_date, expiry_date, credential_url, description)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
      [profile.id, d.type, d.title, d.institution ?? null, d.issued_date ?? null,
       d.expiry_date ?? null, d.credential_url ?? null, d.description ?? null]
    );
    return created(credential);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "Unauthorized") return unauthorized();
    console.error(err);
    return serverError();
  }
}
