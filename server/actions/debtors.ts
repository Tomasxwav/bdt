"use server";

import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/db";
import { hashPin, newAccessToken } from "@/lib/tokens";
import { debtorSchema, idField, pinSchema, type DebtorFormInput } from "@/lib/validation/schemas";
import { fail, fromZodError, ok, type ActionResult } from "./result";
import { revalidateAll } from "./revalidate";

export async function createDebtor(input: DebtorFormInput): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();
  const parsed = debtorSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  const debtor = await db.debtor.create({
    data: { ...parsed.data, accessToken: newAccessToken() },
    select: { id: true },
  });
  revalidateAll();
  return ok({ id: debtor.id });
}

export async function updateDebtor(id: string, input: DebtorFormInput): Promise<ActionResult> {
  await requireAdmin();
  const debtorId = idField.parse(id);
  const parsed = debtorSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  const { count } = await db.debtor.updateMany({ where: { id: debtorId }, data: parsed.data });
  if (count === 0) return fail("Ese deudor ya no existe.");
  revalidateAll();
  return ok();
}

export async function deleteDebtor(id: string): Promise<ActionResult> {
  await requireAdmin();
  const debtorId = idField.parse(id);
  // Borra en cascada deudas, abonos y planes.
  const { count } = await db.debtor.deleteMany({ where: { id: debtorId } });
  if (count === 0) return fail("Ese deudor ya no existe.");
  revalidateAll();
  return ok();
}

/** Nuevo link: el anterior deja de funcionar de inmediato. */
export async function regenerateAccessToken(id: string): Promise<ActionResult<{ accessToken: string }>> {
  await requireAdmin();
  const debtorId = idField.parse(id);
  const accessToken = newAccessToken();
  const { count } = await db.debtor.updateMany({ where: { id: debtorId }, data: { accessToken } });
  if (count === 0) return fail("Ese deudor ya no existe.");
  revalidateAll();
  return ok({ accessToken });
}

/** Pone o cambia el PIN de 4 dígitos. */
export async function setDebtorPin(id: string, input: { pin: string }): Promise<ActionResult> {
  await requireAdmin();
  const debtorId = idField.parse(id);
  const parsed = pinSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);

  const pinHash = await hashPin(parsed.data.pin);
  const { count } = await db.debtor.updateMany({ where: { id: debtorId }, data: { pinHash } });
  if (count === 0) return fail("Ese deudor ya no existe.");
  revalidateAll();
  return ok();
}

export async function removeDebtorPin(id: string): Promise<ActionResult> {
  await requireAdmin();
  const debtorId = idField.parse(id);
  const { count } = await db.debtor.updateMany({ where: { id: debtorId }, data: { pinHash: null } });
  if (count === 0) return fail("Ese deudor ya no existe.");
  revalidateAll();
  return ok();
}
