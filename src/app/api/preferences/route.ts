import { NextRequest } from "next/server";
import { z } from "zod";
import { authenticate } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { ok, error, unauthorized, serverError } from "@/lib/response";

const schema = z.object({
  job_types: z.array(z.string()).optional(),
  employment_types: z.array(z.string()).optional(),
  min_salary: z.number().int().min(0).optional(),
  max_salary: z.number().int().min(0).optional(),
  preferred_locations: z.array(z.string()).optional(),
  remote_preference: z.enum(["remote", "hybrid", "onsite", "flexible"]).optional(),
  industries: z.array(z.string()).optional(),
  skill_ids: z.array(z.string().uuid()).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const payload = authenticate(req);
    const profile = await queryOne<{ id: string }>(
      "SELECT id FROM employee_profiles WHERE user_id = $1",
      [payload.userId]
    );
    if (!profile) return error("Employee profile not found", 404);

    const prefs = await queryOne(
      `SELECT jp.*,
        json_agg(jsonb_build_object('id', s.id, 'name', s.name)) FILTER (WHERE s.id IS NOT NULL) AS preferred_skills
       FROM job_preferences jp
       LEFT JOIN preference_skills ps ON ps.job_preference_id = jp.id
       LEFT JOIN skills s ON s.id = ps.skill_id
       WHERE jp.employee_profile_id = $1
       GROUP BY jp.id`,
      [profile.id]
    );
    return ok(prefs);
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
    const parsed = schema.safeParse(body);
    if (!parsed.success) return error(parsed.error.errors[0].message);

    const profile = await queryOne<{ id: string }>(
      "SELECT id FROM employee_profiles WHERE user_id = $1",
      [payload.userId]
    );
    if (!profile) return error("Employee profile not found", 404);

    const d = parsed.data;
    const { skill_ids, ...prefFields } = d;

    // Upsert preferences
    const [prefs] = await query(
      `INSERT INTO job_preferences (employee_profile_id, job_types, employment_types, min_salary, max_salary, preferred_locations, remote_preference, industries)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
       ON CONFLICT (employee_profile_id) DO UPDATE SET
         job_types = COALESCE(EXCLUDED.job_types, job_preferences.job_types),
         employment_types = COALESCE(EXCLUDED.employment_types, job_preferences.employment_types),
         min_salary = COALESCE(EXCLUDED.min_salary, job_preferences.min_salary),
         max_salary = COALESCE(EXCLUDED.max_salary, job_preferences.max_salary),
         preferred_locations = COALESCE(EXCLUDED.preferred_locations, job_preferences.preferred_locations),
         remote_preference = COALESCE(EXCLUDED.remote_preference, job_preferences.remote_preference),
         industries = COALESCE(EXCLUDED.industries, job_preferences.industries),
         updated_at = NOW()
       RETURNING *`,
      [profile.id, prefFields.job_types ?? null, prefFields.employment_types ?? null,
       prefFields.min_salary ?? null, prefFields.max_salary ?? null,
       prefFields.preferred_locations ?? null, prefFields.remote_preference ?? null,
       prefFields.industries ?? null]
    );

    // Sync preference skills if provided
    if (skill_ids !== undefined) {
      await query("DELETE FROM preference_skills WHERE job_preference_id = $1", [prefs.id]);
      if (skill_ids.length > 0) {
        const vals = skill_ids.map((sid, i) => `($1, $${i + 2})`).join(", ");
        await query(
          `INSERT INTO preference_skills (job_preference_id, skill_id) VALUES ${vals} ON CONFLICT DO NOTHING`,
          [prefs.id, ...skill_ids]
        );
      }
    }

    return ok(prefs);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "Unauthorized") return unauthorized();
    console.error(err);
    return serverError();
  }
}
