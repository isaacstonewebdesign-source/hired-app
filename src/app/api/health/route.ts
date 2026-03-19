import { queryOne } from "@/lib/db";
import { ok, serverError } from "@/lib/response";

export async function GET() {
  try {
    await queryOne("SELECT 1");
    return ok({ status: "ok", db: "connected" });
  } catch {
    return serverError("Database unreachable");
  }
}
