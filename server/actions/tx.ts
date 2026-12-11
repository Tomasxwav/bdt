import "server-only";
import type { Prisma } from "@/lib/generated/prisma/client";
import { toDateOnly, type DateOnly } from "@/lib/finance/dates";

/** Error con mensaje apto para mostrar al usuario; aborta la transacción. */
export class UserFacingError extends Error {
  constructor(
    message: string,
    public fieldErrors?: Record<string, string>,
  ) {
    super(message);
  }
}

export type LockedDebt = {
  id: string;
  amountCents: number;
  lentAt: DateOnly;
  forgiven: boolean;
  paidCents: number;
  firstPaidAt: DateOnly | null;
};

/**
 * Bloquea la fila de la deuda (SELECT … FOR UPDATE) para que dos abonos
 * simultáneos no puedan pasarse del saldo, y devuelve sus totales.
 * `excludePaymentId` permite calcular el saldo sin un abono que se edita.
 */
export async function lockDebt(
  tx: Prisma.TransactionClient,
  debtId: string,
  excludePaymentId?: string,
): Promise<LockedDebt> {
  const rows = await tx.$queryRaw<{ id: string }[]>`
    SELECT "id" FROM "Debt" WHERE "id" = ${debtId} FOR UPDATE
  `;
  if (rows.length === 0) throw new UserFacingError("Esa deuda ya no existe.");

  const debt = await tx.debt.findUniqueOrThrow({
    where: { id: debtId },
    select: { id: true, amountCents: true, lentAt: true, forgivenAt: true },
  });
  const agg = await tx.payment.aggregate({
    where: { debtId, ...(excludePaymentId ? { id: { not: excludePaymentId } } : {}) },
    _sum: { amountCents: true },
    _min: { paidAt: true },
  });

  return {
    id: debt.id,
    amountCents: debt.amountCents,
    lentAt: toDateOnly(debt.lentAt),
    forgiven: debt.forgivenAt !== null,
    paidCents: agg._sum.amountCents ?? 0,
    firstPaidAt: agg._min.paidAt ? toDateOnly(agg._min.paidAt) : null,
  };
}
