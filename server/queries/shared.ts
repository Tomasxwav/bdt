import "server-only";
import type { db } from "@/lib/db";
import { computeDebtBalance, type DebtBalance } from "@/lib/finance/balance";
import { toDateOnly, type DateOnly } from "@/lib/finance/dates";
import { sumCents } from "@/lib/finance/money";
import { planProgress, type PlanProgress } from "@/lib/finance/planner";
import type { PaymentPlan } from "@/lib/generated/prisma/client";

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

/**
 * Avance de un plan comprometido. Cuentan los abonos CAPTURADOS después de
 * comprometerse (los anteriores ya estaban descontados en balanceAtCommit).
 */
export function progressOfPlan(
  plan: Pick<PaymentPlan, "frequency" | "startDate" | "amountPerPeriodCents" | "balanceAtCommitCents" | "createdAt">,
  debts: readonly DebtRow[],
  today: DateOnly,
): PlanProgress {
  const paidSinceCommit = sumCents(
    debts.flatMap((d) => d.payments).filter((p) => p.createdAt > plan.createdAt).map((p) => p.amountCents),
  );
  return planProgress(
    {
      frequency: plan.frequency,
      startDate: toDateOnly(plan.startDate),
      amountPerPeriodCents: plan.amountPerPeriodCents,
      balanceAtCommitCents: plan.balanceAtCommitCents,
    },
    paidSinceCommit,
    today,
  );
}
