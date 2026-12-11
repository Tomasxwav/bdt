"use server";

import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/db";
import { fromDateOnly } from "@/lib/finance/dates";
import { formatMXN } from "@/lib/finance/money";
import { debtSchema, idField, type DebtFormInput } from "@/lib/validation/schemas";
import { fail, fromZodError, ok, type ActionResult } from "./result";
import { revalidateAll } from "./revalidate";
import { lockDebt, UserFacingError } from "./tx";

export async function createDebt(debtorId: string, input: DebtFormInput): Promise<ActionResult<{ id: string }>> {
  await requireAdmin();
  const id = idField.parse(debtorId);
  const parsed = debtSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const { amount, lentAt, dueDate, ...rest } = parsed.data;

  const exists = await db.debtor.count({ where: { id } });
  if (!exists) return fail("Ese deudor ya no existe.");

  const debt = await db.debt.create({
    data: {
      ...rest,
      debtorId: id,
      amountCents: amount,
      lentAt: fromDateOnly(lentAt),
      dueDate: dueDate ? fromDateOnly(dueDate) : null,
    },
    select: { id: true },
  });
  revalidateAll();
  return ok({ id: debt.id });
}

export async function updateDebt(debtId: string, input: DebtFormInput): Promise<ActionResult> {
  await requireAdmin();
  const id = idField.parse(debtId);
  const parsed = debtSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const { amount, lentAt, dueDate, ...rest } = parsed.data;

  try {
    await db.$transaction(async (tx) => {
      const debt = await lockDebt(tx, id);
      if (amount < debt.paidCents) {
        throw new UserFacingError(
          `Ya te abonaron ${formatMXN(debt.paidCents)}; el monto no puede ser menor.`,
          { amount: "Menor a lo ya abonado" },
        );
      }
      if (debt.firstPaidAt && lentAt > debt.firstPaidAt) {
        throw new UserFacingError("Hay abonos anteriores a esa fecha de préstamo.", {
          lentAt: "Es posterior al primer abono",
        });
      }
      await tx.debt.update({
        where: { id },
        data: {
          ...rest,
          amountCents: amount,
          lentAt: fromDateOnly(lentAt),
          dueDate: dueDate ? fromDateOnly(dueDate) : null,
        },
      });
    });
  } catch (e) {
    if (e instanceof UserFacingError) return fail(e.message, e.fieldErrors);
    throw e;
  }
  revalidateAll();
  return ok();
}

export async function deleteDebt(debtId: string): Promise<ActionResult> {
  await requireAdmin();
  const id = idField.parse(debtId);
  const { count } = await db.debt.deleteMany({ where: { id } });
  if (count === 0) return fail("Esa deuda ya no existe.");
  revalidateAll();
  return ok();
}

/** Perdonar lo que falta de una deuda (o deshacer el perdón). */
export async function setDebtForgiven(debtId: string, forgiven: boolean): Promise<ActionResult> {
  await requireAdmin();
  const id = idField.parse(debtId);
  const { count } = await db.debt.updateMany({
    where: { id },
    data: { forgivenAt: forgiven ? new Date() : null },
  });
  if (count === 0) return fail("Esa deuda ya no existe.");
  revalidateAll();
  return ok();
}
