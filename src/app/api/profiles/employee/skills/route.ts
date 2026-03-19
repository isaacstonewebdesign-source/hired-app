import { NextRequest } from "next/server";
import { z } from "zod";
import { authenticate } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { ok, error, unauthorized, serverError } from "@/lib/response";

const addSchema = z.object({
  skill_id: z.string().uuid(),
  proficiency_level: z.enum(["beginner", "intermediate", "advanced", "expert"]).optional(),
  years_used: z.number().int().min(0).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const payload = authenticate(req);
    const profile = await queryOne<{ id: string }>(
      "SELECT id FROM employee_profiles WHERE user_id = $1",
      [payload.userId]
    );
    if (!profile) return error("Employee profile not found", 404);

    const skills = await query(
      `SELECT s.id, s.name, s.category, es.proficiency_level, es.years_used
       FROM employee_skills es JOIN skills s ON s.id = es.skill_id
       WHERE es.employee_profile_id = $1`,
      [profile.id]
    );
    return ok(skills);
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
    const parsed = addSchema.safeParse(body);
    if (!parsed.success) return error(parsed.error.errors[0].message);

    const profile = await queryOne<{ id: string }>(
      "SELECT id FROM employee_profiles WHERE user_id = $1",
      [payload.userId]
    );
    if (!profile) return error("Employee profile not found", 404);

    const { skill_id, proficiency_level, years_used } = parsed.data;
    const [row] = await query(
      `INSERT INTO employee_skills (employee_profile_id, skill_id, proficiency_level, years_used)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (employee_profile_id, skill_id) DO UPDATE
         SET proficiency_level = EXCLUDED.proficiency_level, years_used = EXCLUDED.years_used
       RETURNING *`,
      [profile.id, skill_id, proficiency_level ?? null, years_used ?? 0]
    );
    return ok(row);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "Unauthorized") return unauthorized();
    console.error(err);
    return serverError();
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const payload = authenticate(req);
    const { skill_id } = await req.json();
    if (!skill_id) return error("skill_id required");

    const profile = await queryOne<{ id: string }>(
      "SELECT id FROM employee_profiles WHERE user_id = $1",
      [payload.userId]
    );
    if (!profile) return error("Employee profile not found", 404);

    await query(
      "DELETE FROM employee_skills WHERE employee_profile_id = $1 AND skill_id = $2",
      [profile.id, skill_id]
    );
    return ok({ message: "Skill removed" });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "Unauthorized") return unauthorized();
    console.error(err);
    return serverError();
  }
}
