import { NextRequest } from "next/server";
import { authenticate } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { ok, error, unauthorized, serverError } from "@/lib/response";

// Employers discover employee candidates they haven't swiped on yet
export async function GET(req: NextRequest) {
  try {
    const payload = authenticate(req);

    const { searchParams } = new URL(req.url);
    const limit = Math.min(parseInt(searchParams.get("limit") ?? "20"), 50);
    const location = searchParams.get("location");
    const min_experience = searchParams.get("min_experience");
    const skill = searchParams.get("skill");
    const remote = searchParams.get("remote");

    // Employees can also discover employers (companies)
    const isEmployer = payload.role === "employer";

    if (isEmployer) {
      // Employers browse employee profiles
      let sql = `
        SELECT
          ep.id AS profile_id,
          u.id AS user_id,
          ep.first_name,
          ep.last_name,
          ep.headline,
          ep.bio,
          ep.location,
          ep.years_of_experience,
          ep.open_to_work,
          u.avatar_url,
          json_agg(DISTINCT jsonb_build_object('id', s.id, 'name', s.name, 'proficiency_level', es.proficiency_level)) FILTER (WHERE s.id IS NOT NULL) AS skills,
          jp.remote_preference,
          jp.min_salary,
          jp.max_salary,
          jp.employment_types
        FROM employee_profiles ep
        JOIN users u ON u.id = ep.user_id
        LEFT JOIN employee_skills es ON es.employee_profile_id = ep.id
        LEFT JOIN skills s ON s.id = es.skill_id
        LEFT JOIN job_preferences jp ON jp.employee_profile_id = ep.id
        WHERE ep.open_to_work = true
          AND u.is_active = true
          AND u.id != $1
          AND u.id NOT IN (
            SELECT swiped_id FROM swipes WHERE swiper_id = $1
          )
      `;
      const params: unknown[] = [payload.userId];

      if (location) {
        params.push(`%${location}%`);
        sql += ` AND ep.location ILIKE $${params.length}`;
      }
      if (min_experience) {
        params.push(parseInt(min_experience));
        sql += ` AND ep.years_of_experience >= $${params.length}`;
      }
      if (remote) {
        params.push(remote);
        sql += ` AND jp.remote_preference = $${params.length}`;
      }
      if (skill) {
        params.push(`%${skill}%`);
        sql += ` AND EXISTS (
          SELECT 1 FROM employee_skills es2
          JOIN skills s2 ON s2.id = es2.skill_id
          WHERE es2.employee_profile_id = ep.id AND s2.name ILIKE $${params.length}
        )`;
      }

      sql += ` GROUP BY ep.id, u.id, jp.remote_preference, jp.min_salary, jp.max_salary, jp.employment_types`;
      sql += ` ORDER BY RANDOM() LIMIT $${params.length + 1}`;
      params.push(limit);

      const candidates = await query(sql, params);
      return ok({ type: "candidates", results: candidates });
    } else {
      // Employees browse employer profiles
      const employerProfile = await queryOne<{ id: string }>(
        "SELECT id FROM employee_profiles WHERE user_id = $1",
        [payload.userId]
      );
      if (!employerProfile) return error("Complete your employee profile first", 400);

      let sql = `
        SELECT
          ep.id AS profile_id,
          u.id AS user_id,
          ep.company_name,
          ep.company_description,
          ep.industry,
          ep.company_size,
          ep.location,
          ep.website_url,
          ep.logo_url,
          u.avatar_url
        FROM employer_profiles ep
        JOIN users u ON u.id = ep.user_id
        WHERE u.is_active = true
          AND u.id != $1
          AND u.id NOT IN (
            SELECT swiped_id FROM swipes WHERE swiper_id = $1
          )
      `;
      const params: unknown[] = [payload.userId];

      if (location) {
        params.push(`%${location}%`);
        sql += ` AND ep.location ILIKE $${params.length}`;
      }

      sql += ` ORDER BY RANDOM() LIMIT $${params.length + 1}`;
      params.push(limit);

      const employers = await query(sql, params);
      return ok({ type: "employers", results: employers });
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg === "Unauthorized") return unauthorized();
    console.error(err);
    return serverError();
  }
}
