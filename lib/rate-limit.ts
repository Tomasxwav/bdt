import "server-only";
import { db } from "@/lib/db";

export type RateLimitResult = { ok: true } | { ok: false; retryAfterSeconds: number };

/**
 * Rate limit de ventana fija guardado en Postgres (en Vercel la memoria no
 * se comparte entre invocaciones). Incrementa de forma atómica con un upsert.
 *
 * Uso: `await rateLimit(`pin:${debtorId}:${ip}`, { limit: 5, windowSeconds: 900 })`
 */
export async function rateLimit(
  key: string,
  { limit, windowSeconds }: { limit: number; windowSeconds: number },
): Promise<RateLimitResult> {
  const now = new Date();
  const windowStartCutoff = new Date(now.getTime() - windowSeconds * 1000);

  // Un solo statement: si la ventana expiró, reinicia; si no, incrementa.
  const rows = await db.$queryRaw<{ count: number; windowStart: Date }[]>`
    INSERT INTO "RateLimit" ("key", "count", "windowStart")
    VALUES (${key}, 1, ${now})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimit"."windowStart" < ${windowStartCutoff}
                     THEN 1 ELSE "RateLimit"."count" + 1 END,
      "windowStart" = CASE WHEN "RateLimit"."windowStart" < ${windowStartCutoff}
                     THEN ${now} ELSE "RateLimit"."windowStart" END
    RETURNING "count", "windowStart"
  `;

  const { count, windowStart } = rows[0];
  if (count <= limit) return { ok: true };

  const resetAt = windowStart.getTime() + windowSeconds * 1000;
  return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((resetAt - now.getTime()) / 1000)) };
}

/** Borra el contador (p. ej. después de un PIN correcto). */
export async function resetRateLimit(key: string): Promise<void> {
  await db.rateLimit.deleteMany({ where: { key } });
}
