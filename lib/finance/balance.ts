import { percentOf, sumCents, type Cents } from "./money";
import type { DateOnly } from "./dates";

/**
 * Cálculo de saldos. El saldo nunca se guarda: siempre sale de aquí, a partir
 * del monto de cada deuda y sus abonos.
 */

export type DebtStatus = "ACTIVE" | "OVERDUE" | "PAID" | "FORGIVEN";

export type DebtLike = {
  amountCents: Cents;
  dueDate: DateOnly | null;
  forgiven: boolean;
  payments: readonly { amountCents: Cents }[];
};

export type DebtBalance = {
  amountCents: Cents;
  paidCents: Cents;
  /** Lo que se dejó de cobrar por perdón (0 si no se perdonó) */
  forgivenCents: Cents;
  remainingCents: Cents;
  /** 0–100, pagado sobre lo que efectivamente se tenía que pagar */
  progressPct: number;
  status: DebtStatus;
};

export function computeDebtBalance(debt: DebtLike, today: DateOnly): DebtBalance {
  const paidCents = sumCents(debt.payments.map((p) => p.amountCents));
  const openCents = Math.max(0, debt.amountCents - paidCents);
  const forgivenCents = debt.forgiven ? openCents : 0;
  const remainingCents = openCents - forgivenCents;
  const payableCents = debt.amountCents - forgivenCents;

  let status: DebtStatus;
  if (remainingCents === 0) status = forgivenCents > 0 ? "FORGIVEN" : "PAID";
  else if (debt.dueDate !== null && debt.dueDate < today) status = "OVERDUE";
  else status = "ACTIVE";

  return {
    amountCents: debt.amountCents,
    paidCents,
    forgivenCents,
    remainingCents,
    progressPct: payableCents > 0 ? percentOf(paidCents, payableCents) : 100,
    status,
  };
}

export type DebtorSummary = {
  totalCents: Cents;
  paidCents: Cents;
  forgivenCents: Cents;
  remainingCents: Cents;
  progressPct: number;
  openDebts: number;
  overdueDebts: number;
  /** Tuvo deudas y ya no debe nada */
  settled: boolean;
};

export function summarizeDebts(balances: readonly DebtBalance[]): DebtorSummary {
  const totalCents = sumCents(balances.map((b) => b.amountCents));
  const paidCents = sumCents(balances.map((b) => b.paidCents));
  const forgivenCents = sumCents(balances.map((b) => b.forgivenCents));
  const remainingCents = sumCents(balances.map((b) => b.remainingCents));
  const payable = totalCents - forgivenCents;
  return {
    totalCents,
    paidCents,
    forgivenCents,
    remainingCents,
    progressPct: payable > 0 ? percentOf(paidCents, payable) : balances.length ? 100 : 0,
    openDebts: balances.filter((b) => b.remainingCents > 0).length,
    overdueDebts: balances.filter((b) => b.status === "OVERDUE").length,
    settled: balances.length > 0 && remainingCents === 0,
  };
}

/** Lo máximo que se puede abonar a una deuda (para validar un abono nuevo). */
export function maxPaymentCents(debt: DebtLike): Cents {
  if (debt.forgiven) return 0;
  const paid = sumCents(debt.payments.map((p) => p.amountCents));
  return Math.max(0, debt.amountCents - paid);
}
