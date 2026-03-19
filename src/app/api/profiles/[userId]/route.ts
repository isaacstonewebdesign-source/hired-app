import { NextRequest } from "next/server";
import { queryOne, query } from "@/lib/db";
import { ok, notFound, serverError } from "@/lib/response";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  try {
    const { userId } = await params;

    const user = await queryOne<{ role: string }>(
      "SELECT role FROM users WHERE id = $1 AND is_active = true",
      [userId]
    );
    if (!user) return notFound("User not found");

    if (user.role === "employee") {
      const profile = await queryOne(
        `SELECT ep.*, u.avatar_url,
          json_agg(DISTINCT jsonb_build_object('id', s.id, 'name', s.name, 'category', s.category, 'proficiency_level', es.proficiency_level)) FILTER (WHERE s.id IS NOT NULL) AS skills,
          json_agg(DISTINCT jsonb_build_object('id', c.id, 'type', c.type, 'title', c.title, 'institution', c.institution, 'issued_date', c.issued_date)) FILTER (WHERE c.id IS NOT NULL) AS credentials
         FROM employee_profiles ep
         JOIN users u ON u.id = ep.user_id
         LEFT JOIN employee_skills es ON es.employee_profile_id = ep.id
         LEFT JOIN skills s ON s.id = es.skill_id
         LEFT JOIN credentials c ON c.employee_profile_id = ep.id
         WHERE ep.user_id = $1
         GROUP BY ep.id, u.avatar_url`,
        [userId]
      );
      return profile ? ok({ role: "employee", profile }) : notFound();
    } else {
      const profile = await queryOne(
        "SELECT ep.*, u.avatar_url FROM employer_profiles ep JOIN users u ON u.id = ep.user_id WHERE ep.user_id = $1",
        [userId]
      );
      return profile ? ok({ role: "employer", profile }) : notFound();
    }
  } catch (err) {
    console.error(err);
    return serverError();
  }
}
