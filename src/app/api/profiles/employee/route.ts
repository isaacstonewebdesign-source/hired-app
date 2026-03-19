import { NextRequest } from "next/server";
import { z } from "zod";
import { authenticate } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { ok, created, error, unauthorized, serverError } from "@/lib/response";

const schema = z.object({
  first_name: z.string().min(1),
  last_name: z.string().min(1),
  headline: z.string().optional(),
  bio: z.string().optional(),
  location: z.string().optional(),
  resume_url: z.string().url().optional(),
  linkedin_url: z.string().url().optional(),
  github_url: z.string().url().optional(),
  portfolio_url: z.string().url().optional(),
  years_of_experience: z.number().int().min(0).optional(),
  open_to_work: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const payload = authenticate(req);
    const profile = await queryOne(
      `SELECT ep.*,
        json_agg(DISTINCT jsonb_build_object('id', s.id, 'name', s.name, 'category', s.category, 'proficiency_level', es.proficiency_level, 'years_used', es.years_used)) FILTER (WHERE s.id IS NOT NULL) AS skills,
        json_agg(DISTINCT jsonb_build_object('id', c.id, 'type', c.type, 'title', c.title, 'institution', c.institution, 'issued_date', c.issued_date)) FILTER (WHERE c.id IS NOT NULL) AS credentials
       FROM employee_profiles ep
       LEFT JOIN employee_skills es ON es.employee_profile_id = ep.id
       LEFT JOIN skills s ON s.id = es.skill_id
       LEFT JOIN credentials c ON c.employee_profile_id = ep.id
       WHERE ep.user_id = $1
       GROUP BY ep.id`,
      [payload.userId]
    );
    if (!profile) return error("Profile not found", 404);
    return ok(profile);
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
    if (payload.role !== "employee") return error("Only employees can create employee profiles", 403);

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return error(parsed.error.errors[0].message);

    const existing = await queryOne("SELECT id FROM employee_profiles WHERE user_id = $1", [payload.userId]);
    if (existing) return error("Profile already exists. Use PUT to update.", 409);

    const d = parsed.data;
    const [profile] = await query(
      `INSERT INTO employee_profiles (user_id, first_name, last_name, headline, bio, location, resume_url, linkedin_url, github_url, portfolio_url, years_of_experience, open_to_work)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       RETURNING *`,
      [payload.userId, d.first_name, d.last_name, d.headline ?? null, d.bio ?? null, d.location ?? null,
       d.resume_url ?? null, d.linkedin_url ?? null, d.github_url ?? null, d.portfolio_url ?? null,
       d.years_of_experience ?? 0, d.open_to_work ?? true]
    );
    return created(profile);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "Unauthorized") return unauthorized();
    console.error(err);
    return serverError();
  }
}

export async function PUT(req: NextRequest) {
  try {
    const payload = authenticate(req);
    const body = await req.json();
    const parsed = schema.partial().safeParse(body);
    if (!parsed.success) return error(parsed.error.errors[0].message);

    const d = parsed.data;
    const fields = Object.entries(d).filter(([, v]) => v !== undefined);
    if (!fields.length) return error("No fields to update");

    const setClause = fields.map(([k], i) => `${k} = $${i + 2}`).join(", ");
    const values = fields.map(([, v]) => v);

    const [profile] = await query(
      `UPDATE employee_profiles SET ${setClause}, updated_at = NOW() WHERE user_id = $1 RETURNING *`,
      [payload.userId, ...values]
    );
    if (!profile) return error("Profile not found", 404);
    return ok(profile);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "Unauthorized") return unauthorized();
    console.error(err);
    return serverError();
  }
}
