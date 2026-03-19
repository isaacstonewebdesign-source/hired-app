import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { queryOne } from "@/lib/db";
import { signToken } from "@/lib/auth";
import { ok, error, serverError } from "@/lib/response";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) return error(parsed.error.errors[0].message);

    const { email, password } = parsed.data;

    const user = await queryOne<{
      id: string;
      email: string;
      role: string;
      password_hash: string;
      is_active: boolean;
    }>(
      "SELECT id, email, role, password_hash, is_active FROM users WHERE email = $1",
      [email]
    );

    if (!user || !user.is_active) return error("Invalid credentials", 401);

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) return error("Invalid credentials", 401);

    const token = signToken({
      userId: user.id,
      email: user.email,
      role: user.role as "employee" | "employer",
    });

    const { password_hash: _, ...safeUser } = user;
    return ok({ token, user: safeUser });
  } catch (err) {
    console.error(err);
    return serverError();
  }
}
