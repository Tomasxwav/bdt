import "server-only";
import type { db } from "@/lib/db";
import { computeDebtBalance, type DebtBalance } from "@/lib/finance/balance";
import { toDateOnly, type DateOnly } from "@/lib/finance/dates";

/** Include de Prisma para traer una deuda con sus abonos (más reciente primero). */
export const debtWithPayments = {
  include: { payments: { orderBy: { paidAt: "desc" as const } } },
} as const;

export type DebtRow = Awaited<ReturnType<typeof db.debt.findFirstOrThrow<typeof debtWithPayments>>>;

export function balanceOf(debt: DebtRow, today: DateOnly): DebtBalance {
  return computeDebtBalance(
    {
      amountCents: debt.amountCents,
      dueDate: debt.dueDate ? toDateOnly(debt.dueDate) : null,
      forgiven: debt.forgivenAt !== null,
      payments: debt.payments,
    },
    today,
  );
}
