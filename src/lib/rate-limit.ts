import { db } from "@/db";
import { sql } from "drizzle-orm";

type RateLimitResult = { ok: true; remaining: number } | { ok: false; remaining: 0; retryAfterMs: number };

/**
 * Shared Postgres-backed fixed-window rate limiter (works across Vercel instances).
 * A single atomic UPSERT increments the counter and resets expired windows.
 */
export async function rateLimit(key: string, limit: number, windowMs: number): Promise<RateLimitResult> {
  const result = await db().execute<{ count: number | string; reset_at: string | Date }>(sql`
    INSERT INTO "login_rate_limits" ("key", "count", "reset_at", "updated_at")
    VALUES (${key}, 1, now() + (${windowMs}::double precision * interval '1 millisecond'), now())
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "login_rate_limits"."reset_at" <= now() THEN 1 ELSE "login_rate_limits"."count" + 1 END,
      "reset_at" = CASE WHEN "login_rate_limits"."reset_at" <= now()
        THEN now() + (${windowMs}::double precision * interval '1 millisecond')
        ELSE "login_rate_limits"."reset_at" END,
      "updated_at" = now()
    RETURNING "count", "reset_at"
  `);

  const row = result.rows[0];
  if (!row) throw new Error("Rate limit update failed");
  const count = Number(row.count);
  const resetAt = new Date(row.reset_at).getTime();
  const ok = count <= limit;
  return ok
    ? { ok: true, remaining: Math.max(0, limit - count) }
    : { ok: false, remaining: 0, retryAfterMs: Math.max(0, resetAt - Date.now()) };
}

export function getClientIp(request: Request) {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return "unknown";
}
