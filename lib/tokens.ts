import "server-only";
import { nanoid } from "nanoid";
import bcrypt from "bcryptjs";

/** Token del link del deudor: 24 caracteres de nanoid (~143 bits). */
export function newAccessToken(): string {
  return nanoid(24);
}

export function hashPin(pin: string): Promise<string> {
  return bcrypt.hash(pin, 10);
}

export function verifyPin(pin: string, hash: string): Promise<boolean> {
  return bcrypt.compare(pin, hash);
}
