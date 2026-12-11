"use server";

import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/db";
import { fromDateOnly, todayDateOnly } from "@/lib/finance/dates";
import { formatMXN } from "@/lib/finance/money";
import { idField, paymentSchema, type PaymentData, type PaymentFormInput } from "@/lib/validation/schemas";
import { fail, fromZodError, ok, type ActionResult } from "./result";
import { revalidateAll } from "./revalidate";
import { lockDebt, UserFacingError, type LockedDebt } from "./tx";

function assertPaymentFits(debt: LockedDebt, data: PaymentData) {
  if (debt.forgiven) {
    throw new UserFacingError("Esa deuda está perdonada; deshaz el perdón para registrar abonos.");
  }
  const remaining = debt.amountCents - debt.paidCents;
  if (remaining <= 0) throw new UserFacingError("Esa deuda ya está liquidada.");
  if (data.amount > remaining) {
    throw new UserFacingError(`Solo faltan ${formatMXN(remaining)} en esta deuda.`, {
      amount: `Máximo ${formatMXN(remaining)}`,
    });
  }
  if (data.paidAt < debt.lentAt) {
    throw new UserFacingError("El abono no puede ser antes del préstamo.", {
      paidAt: "Es anterior al préstamo",
    });
  }
  if (data.paidAt > todayDateOnly()) {
    throw new UserFacingError("No se pueden registrar abonos con fecha futura.", {
      paidAt: "Es una fecha futura",
    });
  }
}

export async function createPayment(debtId: string, input: PaymentFormInput): Promise<ActionResult> {
  await requireAdmin();
  const id = idField.parse(debtId);
  const parsed = paymentSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const data = parsed.data;

  try {
    await db.$transaction(async (tx) => {
      const debt = await lockDebt(tx, id);
      assertPaymentFits(debt, data);
      await tx.payment.create({
        data: {
          debtId: id,
          amountCents: data.amount,
          paidAt: fromDateOnly(data.paidAt),
          method: data.method,
          note: data.note,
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

export async function updatePayment(paymentId: string, input: PaymentFormInput): Promise<ActionResult> {
  await requireAdmin();
  const id = idField.parse(paymentId);
  const parsed = paymentSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const data = parsed.data;

  try {
    await db.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({ where: { id }, select: { debtId: true } });
      if (!payment) throw new UserFacingError("Ese abono ya no existe.");
      const debt = await lockDebt(tx, payment.debtId, id);
      assertPaymentFits(debt, data);
      await tx.payment.update({
        where: { id },
        data: {
          amountCents: data.amount,
          paidAt: fromDateOnly(data.paidAt),
          method: data.method,
          note: data.note,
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

export async function deletePayment(paymentId: string): Promise<ActionResult> {
  await requireAdmin();
  const id = idField.parse(paymentId);
  const { count } = await db.payment.deleteMany({ where: { id } });
  if (count === 0) return fail("Ese abono ya no existe.");
  revalidateAll();
  return ok();
}
