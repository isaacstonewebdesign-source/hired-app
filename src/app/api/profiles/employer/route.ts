import { NextRequest } from "next/server";
import { z } from "zod";
import { authenticate } from "@/lib/auth";
import { query, queryOne } from "@/lib/db";
import { ok, created, error, unauthorized, serverError } from "@/lib/response";

const schema = z.object({
  company_name: z.string().min(1),
  company_description: z.string().optional(),
  industry: z.string().optional(),
  company_size: z.enum(["1-10", "11-50", "51-200", "201-500", "501-1000", "1000+"]).optional(),
  website_url: z.string().url().optional(),
  logo_url: z.string().url().optional(),
  location: z.string().optional(),
  founded_year: z.number().int().min(1800).max(new Date().getFullYear()).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const payload = authenticate(req);
    const profile = await queryOne(
      "SELECT * FROM employer_profiles WHERE user_id = $1",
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
    if (payload.role !== "employer") return error("Only employers can create employer profiles", 403);

    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return error(parsed.error.errors[0].message);

    const existing = await queryOne("SELECT id FROM employer_profiles WHERE user_id = $1", [payload.userId]);
    if (existing) return error("Profile already exists. Use PUT to update.", 409);

    const d = parsed.data;
    const [profile] = await query(
      `INSERT INTO employer_profiles (user_id, company_name, company_description, industry, company_size, website_url, logo_url, location, founded_year)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING *`,
      [payload.userId, d.company_name, d.company_description ?? null, d.industry ?? null,
       d.company_size ?? null, d.website_url ?? null, d.logo_url ?? null,
       d.location ?? null, d.founded_year ?? null]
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
      `UPDATE employer_profiles SET ${setClause}, updated_at = NOW() WHERE user_id = $1 RETURNING *`,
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
