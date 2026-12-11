"use server";

import { headers } from "next/headers";
import { issuePinSession } from "@/lib/auth/debtor-session";
import { rateLimit, resetRateLimit } from "@/lib/rate-limit";
import { verifyPin } from "@/lib/tokens";
import { pinSchema } from "@/lib/validation/schemas";
import { findDebtorByToken } from "@/server/queries/debtor";
import { revalidateAll } from "./revalidate";

export type PinResult = { ok: true } | { ok: false; error: string };

async function clientIp(): Promise<string> {
  const h = await headers();
  // En Vercel, x-forwarded-for lo pone la plataforma (el primer valor es el cliente).
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/**
 * Verifica el PIN del deudor. Rate limit:
 *  - 5 intentos por IP cada 15 min (frena al curioso)
 *  - 20 intentos por deudor cada hora, sin importar la IP (frena a fuerza bruta distribuida)
 */
export async function verifyDebtorPin(token: string, input: { pin: string }): Promise<PinResult> {
  const debtor = await findDebtorByToken(String(token));
  if (!debtor) return { ok: false, error: "Este link ya no es válido." };
  if (!debtor.pinHash) return { ok: true };

  const parsed = pinSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "El PIN son 4 dígitos." };

  const ipKey = `pin:${debtor.id}:${await clientIp()}`;
  const [perIp, perDebtor] = await Promise.all([
    rateLimit(ipKey, { limit: 5, windowSeconds: 15 * 60 }),
    rateLimit(`pin:${debtor.id}`, { limit: 20, windowSeconds: 60 * 60 }),
  ]);
  const blocked = [perIp, perDebtor].find((r) => !r.ok);
  if (blocked && !blocked.ok) {
    const minutes = Math.ceil(blocked.retryAfterSeconds / 60);
    return {
      ok: false,
      error: `Demasiados intentos. Respira, tómate un agüita y vuelve a intentar en ${minutes} min.`,
    };
  }

  if (!(await verifyPin(parsed.data.pin, debtor.pinHash))) {
    return { ok: false, error: "PIN incorrecto. Si no lo recuerdas, pídeselo a Tomás." };
  }

  await resetRateLimit(ipKey);
  await issuePinSession({ id: debtor.id, accessToken: debtor.accessToken, pinHash: debtor.pinHash });
  revalidateAll();
  return { ok: true };
}
