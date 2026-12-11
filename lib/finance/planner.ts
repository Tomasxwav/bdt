import Decimal from "decimal.js";
import type { DateOnly } from "./dates";

/**
 * Planificador de pagos. Funciones puras: el cliente las usa para calcular en
 * vivo y el servidor las vuelve a correr al guardar (nunca confía en el cliente).
 *
 * Calendario por frecuencia (a partir del día en que se arma el plan):
 *  - WEEKLY: cada 7 días; el primer abono es en 7 días.
 *  - BIWEEKLY: quincenas mexicanas, día 15 y último día de cada mes; la
 *    primera es la siguiente quincena después de hoy.
 *  - MONTHLY: el mismo día cada mes (o el último día si ese mes es más corto);
 *    el primer abono es en un mes.
 */

export type PlanFrequency = "WEEKLY" | "BIWEEKLY" | "MONTHLY";
export type PlanMode = "TARGET_DATE" | "FIXED_AMOUNT";

/** Máximo de abonos (~5 años) para que nadie arme un plan a 80 años. */
export const MAX_PERIODS: Record<PlanFrequency, number> = {
  WEEKLY: 260,
  BIWEEKLY: 120,
  MONTHLY: 60,
};

export type PlanPayment = {
  /** Número de abono, empezando en 1 */
  n: number;
  date: DateOnly;
  amountCents: number;
  balanceAfterCents: number;
};

export type Plan = {
  frequency: PlanFrequency;
  startDate: DateOnly;
  balanceCents: number;
  amountPerPeriodCents: number;
  payments: PlanPayment[];
  firstDate: DateOnly;
  endDate: DateOnly;
};

export type PlanOutcome =
  | { ok: true; plan: Plan }
  | { ok: false; reason: "NO_BALANCE" | "INVALID"; message: string }
  | { ok: false; reason: "TOO_SOON"; message: string; firstDate: DateOnly }
  | { ok: false; reason: "TOO_LONG"; message: string; minAmountCents: number; maxDate: DateOnly };

// ─── Fechas (aritmética en UTC sobre "YYYY-MM-DD") ─────────────────────────

function parts(d: DateOnly): [number, number, number] {
  const [y, m, day] = d.split("-").map(Number);
  return [y, m, day];
}

/** Acepta meses/días desbordados (mes 13 → enero siguiente). */
function make(y: number, m: number, day: number): DateOnly {
  return new Date(Date.UTC(y, m - 1, day)).toISOString().slice(0, 10);
}

function daysInMonth(y: number, m: number): number {
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

export function addDays(d: DateOnly, n: number): DateOnly {
  const [y, m, day] = parts(d);
  return make(y, m, day + n);
}

/** Suma meses respetando el día ancla; si no existe en ese mes, usa el último. */
export function addMonthsClamped(d: DateOnly, n: number, anchorDay = parts(d)[2]): DateOnly {
  const [y, m] = parts(d);
  const target = make(y, m + n, 1);
  const [ty, tm] = parts(target);
  return make(ty, tm, Math.min(anchorDay, daysInMonth(ty, tm)));
}

/** Fechas de abono, infinitas y en orden, estrictamente después de `start`. */
export function* paymentDates(start: DateOnly, frequency: PlanFrequency): Generator<DateOnly> {
  if (frequency === "WEEKLY") {
    for (let k = 1; ; k++) yield addDays(start, 7 * k);
  }
  if (frequency === "MONTHLY") {
    const anchor = parts(start)[2];
    for (let k = 1; ; k++) yield addMonthsClamped(start, k, anchor);
  }
  // BIWEEKLY: día 15 y último día de cada mes
  let [y, m] = parts(start);
  for (;;) {
    for (const day of [15, daysInMonth(y, m)]) {
      const d = make(y, m, day);
      if (d > start) yield d;
    }
    [y, m] = parts(make(y, m + 1, 1));
  }
}

export function takeDates(start: DateOnly, frequency: PlanFrequency, count: number): DateOnly[] {
  const out: DateOnly[] = [];
  if (count <= 0) return out;
  for (const d of paymentDates(start, frequency)) {
    out.push(d);
    if (out.length >= count) break;
  }
  return out;
}

export function firstPaymentDate(start: DateOnly, frequency: PlanFrequency): DateOnly {
  return takeDates(start, frequency, 1)[0];
}

/** Última fecha que se puede elegir como meta (la del abono número MAX). */
export function maxTargetDate(start: DateOnly, frequency: PlanFrequency): DateOnly {
  return takeDates(start, frequency, MAX_PERIODS[frequency]).at(-1)!;
}

// ─── Montos ────────────────────────────────────────────────────────────────

/** Redondea hacia arriba al peso completo (los abonos con centavos son feos). */
function ceilToPeso(cents: Decimal): number {
  return cents.div(100).ceil().mul(100).toNumber();
}

/** Reparte el saldo en las fechas dadas; el último abono es lo que reste. */
export function buildPayments(balanceCents: number, amountCents: number, dates: readonly DateOnly[]): PlanPayment[] {
  const payments: PlanPayment[] = [];
  let remaining = balanceCents;
  for (const date of dates) {
    if (remaining <= 0) break;
    const pay = Math.min(amountCents, remaining);
    remaining -= pay;
    payments.push({ n: payments.length + 1, date, amountCents: pay, balanceAfterCents: remaining });
  }
  return payments;
}

function validBalance(balanceCents: number): PlanOutcome | null {
  if (!Number.isSafeInteger(balanceCents) || balanceCents < 0) {
    return { ok: false, reason: "INVALID", message: "Saldo inválido." };
  }
  if (balanceCents === 0) {
    return { ok: false, reason: "NO_BALANCE", message: "No tienes saldo pendiente. Nada que planear." };
  }
  return null;
}

function finish(frequency: PlanFrequency, startDate: DateOnly, balanceCents: number, amount: number, dates: DateOnly[]): PlanOutcome {
  const payments = buildPayments(balanceCents, amount, dates);
  return {
    ok: true,
    plan: {
      frequency,
      startDate,
      balanceCents,
      amountPerPeriodCents: amount,
      payments,
      firstDate: payments[0].date,
      endDate: payments.at(-1)!.date,
    },
  };
}

/** Modo A: "quiero terminar para esta fecha" → cuánto abonar por periodo. */
export function planByTargetDate(input: {
  balanceCents: number;
  frequency: PlanFrequency;
  startDate: DateOnly;
  targetDate: DateOnly;
}): PlanOutcome {
  const { balanceCents, frequency, startDate, targetDate } = input;
  const invalid = validBalance(balanceCents);
  if (invalid) return invalid;

  const max = MAX_PERIODS[frequency];
  const dates: DateOnly[] = [];
  for (const d of paymentDates(startDate, frequency)) {
    if (d > targetDate) break;
    dates.push(d);
    if (dates.length > max) break;
  }

  if (dates.length === 0) {
    const firstDate = firstPaymentDate(startDate, frequency);
    return {
      ok: false,
      reason: "TOO_SOON",
      message: "Esa fecha llega antes de tu primer abono. Elige una más adelante.",
      firstDate,
    };
  }
  if (dates.length > max) {
    return tooLong(balanceCents, frequency, startDate);
  }

  const amount = Math.min(balanceCents, ceilToPeso(new Decimal(balanceCents).div(dates.length)));
  return finish(frequency, startDate, balanceCents, amount, dates);
}

/** Modo B: "puedo abonar tanto" → cuándo terminas. */
export function planByAmount(input: {
  balanceCents: number;
  frequency: PlanFrequency;
  startDate: DateOnly;
  amountPerPeriodCents: number;
}): PlanOutcome {
  const { balanceCents, frequency, startDate, amountPerPeriodCents } = input;
  const invalid = validBalance(balanceCents);
  if (invalid) return invalid;
  if (!Number.isSafeInteger(amountPerPeriodCents) || amountPerPeriodCents <= 0) {
    return { ok: false, reason: "INVALID", message: "Escribe cuánto puedes abonar." };
  }

  const amount = Math.min(amountPerPeriodCents, balanceCents);
  const periods = new Decimal(balanceCents).div(amount).ceil().toNumber();
  if (periods > MAX_PERIODS[frequency]) {
    return tooLong(balanceCents, frequency, startDate);
  }
  return finish(frequency, startDate, balanceCents, amount, takeDates(startDate, frequency, periods));
}

function tooLong(balanceCents: number, frequency: PlanFrequency, startDate: DateOnly): PlanOutcome {
  const minAmountCents = Math.min(
    balanceCents,
    ceilToPeso(new Decimal(balanceCents).div(MAX_PERIODS[frequency])),
  );
  return {
    ok: false,
    reason: "TOO_LONG",
    message: "Así terminarías en más de 5 años. Ni Tomás tiene tanta paciencia.",
    minAmountCents,
    maxDate: maxTargetDate(startDate, frequency),
  };
}

// ─── Seguimiento de un plan comprometido ───────────────────────────────────

export type PlanProgressStatus = "AHEAD" | "ON_TRACK" | "BEHIND" | "COMPLETED";

export type PlanProgress = {
  status: PlanProgressStatus;
  /** Lo que ya debería llevar abonado a hoy según el plan */
  expectedCents: number;
  /** Lo abonado desde que se comprometió */
  paidCents: number;
  /** paid - expected (negativo = atrasado) */
  diffCents: number;
  totalPeriods: number;
  /** Abonos del plan cuya fecha ya pasó (o es hoy) */
  periodsDue: number;
  next: { date: DateOnly; amountCents: number } | null;
};

/**
 * Compara lo abonado contra el calendario del plan. El calendario se
 * reconstruye igual que cuando se armó (misma fecha de inicio y frecuencia).
 */
export function planProgress(
  plan: {
    frequency: PlanFrequency;
    startDate: DateOnly;
    amountPerPeriodCents: number;
    balanceAtCommitCents: number;
  },
  paidSinceCommitCents: number,
  today: DateOnly,
): PlanProgress {
  const periods = Math.max(
    1,
    new Decimal(plan.balanceAtCommitCents).div(Math.max(1, plan.amountPerPeriodCents)).ceil().toNumber(),
  );
  const schedule = buildPayments(
    plan.balanceAtCommitCents,
    plan.amountPerPeriodCents,
    takeDates(plan.startDate, plan.frequency, Math.min(periods, 10_000)),
  );

  let expected = 0;
  let periodsDue = 0;
  for (const p of schedule) {
    if (p.date > today) break;
    expected += p.amountCents;
    periodsDue++;
  }

  const paid = Math.max(0, paidSinceCommitCents);
  const diff = paid - expected;

  let next: PlanProgress["next"] = null;
  if (paid < plan.balanceAtCommitCents) {
    const upcoming = schedule.find((p) => p.date > today);
    if (upcoming) {
      const cumulative = plan.balanceAtCommitCents - upcoming.balanceAfterCents;
      next = { date: upcoming.date, amountCents: Math.max(0, cumulative - paid) };
    }
  }

  const status: PlanProgressStatus =
    paid >= plan.balanceAtCommitCents
      ? "COMPLETED"
      : diff < 0
        ? "BEHIND"
        : diff >= plan.amountPerPeriodCents
          ? "AHEAD"
          : "ON_TRACK";

  return {
    status,
    expectedCents: expected,
    paidCents: paid,
    diffCents: diff,
    totalPeriods: schedule.length,
    periodsDue,
    next,
  };
}
