import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/**
 * "Sesión" del deudor después de escribir bien su PIN.
 *
 * Es una cookie httpOnly, limitada a la ruta de SU link (/d/<token>), con
 * expiración y firma HMAC. La firma incluye el token y el hash del PIN, así
 * que regenerar el link o cambiar el PIN invalida las sesiones anteriores.
 */

const COOKIE_NAME = "bdt_pin";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30; // 30 días

type DebtorKey = { id: string; accessToken: string; pinHash: string };

function secret(): string {
  const s = process.env.BETTER_AUTH_SECRET;
  if (!s) throw new Error("Falta BETTER_AUTH_SECRET");
  return s;
}

function sign(debtor: DebtorKey, exp: number): string {
  return createHmac("sha256", secret())
    .update(`bdt-pin:v1:${debtor.id}:${debtor.accessToken}:${debtor.pinHash}:${exp}`)
    .digest("base64url");
}

export async function issuePinSession(debtor: DebtorKey): Promise<void> {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS;
  (await cookies()).set(COOKIE_NAME, `${exp}.${sign(debtor, exp)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: `/d/${debtor.accessToken}`,
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function hasValidPinSession(debtor: DebtorKey): Promise<boolean> {
  const raw = (await cookies()).get(COOKIE_NAME)?.value;
  if (!raw) return false;
  const [expStr, sig] = raw.split(".");
  const exp = Number(expStr);
  if (!sig || !Number.isInteger(exp) || exp < Date.now() / 1000) return false;

  const expected = Buffer.from(sign(debtor, exp));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
