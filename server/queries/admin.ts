import "server-only";
import { requireAdmin } from "@/lib/auth/admin";
import { db } from "@/lib/db";
import {
  computeDebtBalance,
  summarizeDebts,
  type DebtBalance,
  type DebtorSummary,
} from "@/lib/finance/balance";
import { toDateOnly, todayDateOnly, type DateOnly } from "@/lib/finance/dates";
import { sumCents } from "@/lib/finance/money";
import type { Frequency, PaymentMethod, PlanMode } from "@/lib/generated/prisma/client";

// Data Access Layer del panel: cada función exige sesión de admin y devuelve
// objetos planos y serializables (fechas como "YYYY-MM-DD").

const debtWithPayments = {
  include: { payments: { orderBy: { paidAt: "desc" as const } } },
} as const;

type DebtRow = Awaited<ReturnType<typeof db.debt.findFirstOrThrow<typeof debtWithPayments>>>;

function balanceOf(debt: DebtRow, today: DateOnly): DebtBalance {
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

// ─── Dashboard ───────────────────────────────────────────────────────────────

export type RecentPayment = {
  id: string;
  amountCents: number;
  paidAt: DateOnly;
  method: PaymentMethod;
  concept: string;
  debtorId: string;
  debtorName: string;
};

export type Dashboard = {
  owedCents: number;
  collectedCents: number;
  debtorsCount: number;
  debtorsWithBalance: number;
  overdueDebts: number;
  recentPayments: RecentPayment[];
};

export async function getDashboard(): Promise<Dashboard> {
  await requireAdmin();
  const today = todayDateOnly();

  const [debtors, recent] = await Promise.all([
    db.debtor.findMany({ select: { id: true, debts: debtWithPayments } }),
    db.payment.findMany({
      orderBy: [{ paidAt: "desc" }, { createdAt: "desc" }],
      take: 6,
      include: { debt: { select: { concept: true, debtor: { select: { id: true, name: true, nickname: true } } } } },
    }),
  ]);

  const summaries = debtors.map((d) => summarizeDebts(d.debts.map((debt) => balanceOf(debt, today))));

  return {
    owedCents: sumCents(summaries.map((s) => s.remainingCents)),
    collectedCents: sumCents(summaries.map((s) => s.paidCents)),
    debtorsCount: debtors.length,
    debtorsWithBalance: summaries.filter((s) => s.remainingCents > 0).length,
    overdueDebts: summaries.reduce((acc, s) => acc + s.overdueDebts, 0),
    recentPayments: recent.map((p) => ({
      id: p.id,
      amountCents: p.amountCents,
      paidAt: toDateOnly(p.paidAt),
      method: p.method,
      concept: p.debt.concept,
      debtorId: p.debt.debtor.id,
      debtorName: p.debt.debtor.nickname ?? p.debt.debtor.name,
    })),
  };
}

// ─── Lista de deudores ───────────────────────────────────────────────────────

export type DebtorListItem = {
  id: string;
  name: string;
  nickname: string | null;
  summary: DebtorSummary;
};

export async function listDebtors(): Promise<DebtorListItem[]> {
  await requireAdmin();
  const today = todayDateOnly();
  const debtors = await db.debtor.findMany({
    select: { id: true, name: true, nickname: true, debts: debtWithPayments },
    orderBy: { name: "asc" },
  });

  return debtors
    .map((d) => ({
      id: d.id,
      name: d.name,
      nickname: d.nickname,
      summary: summarizeDebts(d.debts.map((debt) => balanceOf(debt, today))),
    }))
    .sort((a, b) => b.summary.remainingCents - a.summary.remainingCents);
}

// ─── Detalle de un deudor ────────────────────────────────────────────────────

export type DebtDetail = {
  id: string;
  concept: string;
  lentAt: DateOnly;
  dueDate: DateOnly | null;
  notes: string | null;
  forgiven: boolean;
  balance: DebtBalance;
};

export type PaymentDetail = {
  id: string;
  debtId: string;
  concept: string;
  amountCents: number;
  paidAt: DateOnly;
  method: PaymentMethod;
  note: string | null;
};

export type PlanDetail = {
  id: string;
  mode: PlanMode;
  frequency: Frequency;
  amountPerPeriodCents: number;
  balanceAtCommitCents: number;
  startDate: DateOnly;
  endDate: DateOnly;
  createdAt: string;
};

export type DebtorDetail = {
  id: string;
  name: string;
  nickname: string | null;
  phone: string | null;
  notes: string | null;
  accessToken: string;
  hasPin: boolean;
  summary: DebtorSummary;
  debts: DebtDetail[];
  payments: PaymentDetail[];
  activePlan: PlanDetail | null;
};

export async function getDebtorDetail(id: string): Promise<DebtorDetail | null> {
  await requireAdmin();
  const today = todayDateOnly();
  const debtor = await db.debtor.findUnique({
    where: { id },
    include: {
      debts: { ...debtWithPayments, orderBy: [{ lentAt: "desc" }, { createdAt: "desc" }] },
      plans: { where: { active: true }, orderBy: { createdAt: "desc" }, take: 1 },
    },
  });
  if (!debtor) return null;

  const debts: DebtDetail[] = debtor.debts.map((debt) => ({
    id: debt.id,
    concept: debt.concept,
    lentAt: toDateOnly(debt.lentAt),
    dueDate: debt.dueDate ? toDateOnly(debt.dueDate) : null,
    notes: debt.notes,
    forgiven: debt.forgivenAt !== null,
    balance: balanceOf(debt, today),
  }));

  const payments: PaymentDetail[] = debtor.debts
    .flatMap((debt) =>
      debt.payments.map((p) => ({
        id: p.id,
        debtId: debt.id,
        concept: debt.concept,
        amountCents: p.amountCents,
        paidAt: toDateOnly(p.paidAt),
        method: p.method,
        note: p.note,
        sortKey: `${toDateOnly(p.paidAt)}|${p.createdAt.toISOString()}`,
      })),
    )
    // Más reciente primero: por fecha del abono y, a igual fecha, por captura.
    .sort((a, b) => (a.sortKey < b.sortKey ? 1 : -1))
    .map((p) => ({
      id: p.id,
      debtId: p.debtId,
      concept: p.concept,
      amountCents: p.amountCents,
      paidAt: p.paidAt,
      method: p.method,
      note: p.note,
    }));

  const plan = debtor.plans[0];

  return {
    id: debtor.id,
    name: debtor.name,
    nickname: debtor.nickname,
    phone: debtor.phone,
    notes: debtor.notes,
    accessToken: debtor.accessToken,
    hasPin: debtor.pinHash !== null,
    summary: summarizeDebts(debts.map((d) => d.balance)),
    debts,
    payments,
    activePlan: plan
      ? {
          id: plan.id,
          mode: plan.mode,
          frequency: plan.frequency,
          amountPerPeriodCents: plan.amountPerPeriodCents,
          balanceAtCommitCents: plan.balanceAtCommitCents,
          startDate: toDateOnly(plan.startDate),
          endDate: toDateOnly(plan.endDate),
          createdAt: plan.createdAt.toISOString(),
        }
      : null,
  };
}

/** Datos mínimos para el formulario de edición. */
export async function getDebtorForEdit(id: string) {
  await requireAdmin();
  return db.debtor.findUnique({
    where: { id },
    select: { id: true, name: true, nickname: true, phone: true, notes: true },
  });
}
