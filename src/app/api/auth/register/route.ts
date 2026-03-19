import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { query, queryOne } from "@/lib/db";
import { signToken } from "@/lib/auth";
import { created, error, serverError } from "@/lib/response";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(["employee", "employer"]),
  phone: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return error(parsed.error.errors[0].message);

    const { email, password, role, phone } = parsed.data;

    const existing = await queryOne("SELECT id FROM users WHERE email = $1", [email]);
    if (existing) return error("Email already registered", 409);

    const password_hash = await bcrypt.hash(password, 12);

    const [user] = await query<{ id: string; email: string; role: string }>(
      `INSERT INTO users (email, password_hash, role, phone)
       VALUES ($1, $2, $3, $4)
       RETURNING id, email, role`,
      [email, password_hash, role, phone ?? null]
    );

    const token = signToken({ userId: user.id, email: user.email, role: user.role as "employee" | "employer" });

    return created({ token, user });
  } catch (err) {
    console.error(err);
    return serverError();
  }
}
