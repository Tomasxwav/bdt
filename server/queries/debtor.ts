import "server-only";
import { db } from "@/lib/db";
import { hasValidPinSession } from "@/lib/auth/debtor-session";
import { summarizeDebts, type DebtBalance, type DebtorSummary } from "@/lib/finance/balance";
import { toDateOnly, todayDateOnly, type DateOnly } from "@/lib/finance/dates";
import { getMotivation, type Motivation } from "@/lib/finance/milestones";
import type { Frequency, PaymentMethod } from "@/lib/generated/prisma/client";
import { balanceOf, debtWithPayments } from "./shared";

// Vista pública del deudor. NO requiere sesión de admin: el acceso es por
// token (y PIN si tiene). Solo expone datos de ESE deudor y nunca las notas
// privadas de Tomás.

/** Tokens de nanoid: alfabeto URL-safe, 21+ caracteres. */
export function isPlausibleToken(token: string): boolean {
  return /^[A-Za-z0-9_-]{21,64}$/.test(token);
}

export type DebtorAccess = {
  id: string;
  accessToken: string;
  pinHash: string | null;
  name: string;
  nickname: string | null;
};

export async function findDebtorByToken(token: string): Promise<DebtorAccess | null> {
  if (!isPlausibleToken(token)) return null;
  return db.debtor.findUnique({
    where: { accessToken: token },
    select: { id: true, accessToken: true, pinHash: true, name: true, nickname: true },
  });
}

export type DebtorPublicDebt = {
  id: string;
  concept: string;
  lentAt: DateOnly;
  dueDate: DateOnly | null;
  balance: DebtBalance;
};

export type DebtorPublicPayment = {
  id: string;
  concept: string;
  amountCents: number;
  paidAt: DateOnly;
  method: PaymentMethod;
};

export type DebtorPublicPlan = {
  frequency: Frequency;
  amountPerPeriodCents: number;
  startDate: DateOnly;
  endDate: DateOnly;
};

export type DebtorView = {
  displayName: string;
  fullName: string;
  summary: DebtorSummary;
  motivation: Motivation;
  debts: DebtorPublicDebt[];
  payments: DebtorPublicPayment[];
  activePlan: DebtorPublicPlan | null;
  lastPaymentAt: DateOnly | null;
};

export type DebtorViewResult =
  | { status: "not-found" }
  | { status: "locked"; displayName: string }
  | { status: "ok"; view: DebtorView };

export function displayNameOf(d: { name: string; nickname: string | null }): string {
  return d.nickname ?? d.name.split(" ")[0];
}

export async function getDebtorView(token: string): Promise<DebtorViewResult> {
  const access = await findDebtorByToken(token);
  if (!access) return { status: "not-found" };

  if (access.pinHash && !(await hasValidPinSession({ ...access, pinHash: access.pinHash }))) {
    return { status: "locked", displayName: displayNameOf(access) };
  }

  const today = todayDateOnly();
  const debtor = await db.debtor.findUniqueOrThrow({
    where: { id: access.id },
    select: {
      debts: { ...debtWithPayments, orderBy: [{ lentAt: "desc" }, { createdAt: "desc" }] },
      plans: { where: { active: true }, orderBy: { createdAt: "desc" }, take: 1 },
    },
  });

  const debts: DebtorPublicDebt[] = debtor.debts.map((d) => ({
    id: d.id,
    concept: d.concept,
    lentAt: toDateOnly(d.lentAt),
    dueDate: d.dueDate ? toDateOnly(d.dueDate) : null,
    balance: balanceOf(d, today),
  }));

  const payments: DebtorPublicPayment[] = debtor.debts
    .flatMap((d) =>
      d.payments.map((p) => ({
        id: p.id,
        concept: d.concept,
        amountCents: p.amountCents,
        paidAt: toDateOnly(p.paidAt),
        method: p.method,
        sortKey: `${toDateOnly(p.paidAt)}|${p.createdAt.toISOString()}`,
      })),
    )
    .sort((a, b) => (a.sortKey < b.sortKey ? 1 : -1))
    .map((p) => ({
      id: p.id,
      concept: p.concept,
      amountCents: p.amountCents,
      paidAt: p.paidAt,
      method: p.method,
    }));

  const summary = summarizeDebts(debts.map((d) => d.balance));
  const plan = debtor.plans[0];

  return {
    status: "ok",
    view: {
      displayName: displayNameOf(access),
      fullName: access.name,
      summary,
      motivation: getMotivation({
        progressPct: summary.progressPct,
        settled: summary.settled,
        hasDebts: debts.length > 0,
        overdueDebts: summary.overdueDebts,
      }),
      debts,
      payments,
      activePlan: plan
        ? {
            frequency: plan.frequency,
            amountPerPeriodCents: plan.amountPerPeriodCents,
            startDate: toDateOnly(plan.startDate),
            endDate: toDateOnly(plan.endDate),
          }
        : null,
      lastPaymentAt: payments[0]?.paidAt ?? null,
    },
  };
}
