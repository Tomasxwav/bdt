import { describe, expect, it } from "vitest";
import {
  MAX_PERIODS,
  addMonthsClamped,
  buildPayments,
  planByAmount,
  planByTargetDate,
  planProgress,
  takeDates,
} from "../planner";

const sum = (xs: { amountCents: number }[]) => xs.reduce((a, b) => a + b.amountCents, 0);

describe("calendario", () => {
  it("semanal: cada 7 días empezando en una semana", () => {
    expect(takeDates("2026-12-11", "WEEKLY", 3)).toEqual(["2026-12-18", "2026-12-25", "2027-01-01"]);
  });

  it("quincenal: día 15 y último día de mes (incluye febrero)", () => {
    expect(takeDates("2026-12-11", "BIWEEKLY", 3)).toEqual(["2026-12-15", "2026-12-31", "2027-01-15"]);
    expect(takeDates("2027-02-10", "BIWEEKLY", 3)).toEqual(["2027-02-15", "2027-02-28", "2027-03-15"]);
    expect(takeDates("2028-02-15", "BIWEEKLY", 2)).toEqual(["2028-02-29", "2028-03-15"]);
  });

  it("quincenal: si hoy es quincena, la siguiente es la próxima", () => {
    expect(takeDates("2026-12-31", "BIWEEKLY", 1)).toEqual(["2027-01-15"]);
  });

  it("mensual: respeta el día 31 aunque pase por meses cortos", () => {
    expect(takeDates("2027-01-31", "MONTHLY", 3)).toEqual(["2027-02-28", "2027-03-31", "2027-04-30"]);
    expect(addMonthsClamped("2026-12-11", 1)).toBe("2027-01-11");
  });
});

describe("buildPayments", () => {
  it("el último abono es lo que resta y el saldo termina en cero", () => {
    const p = buildPayments(100000, 30000, ["a", "b", "c", "d", "e"]);
    expect(p.map((x) => x.amountCents)).toEqual([30000, 30000, 30000, 10000]);
    expect(p.at(-1)!.balanceAfterCents).toBe(0);
  });
});

describe("planByTargetDate (modo A)", () => {
  it("reparte $7,500 en quincenas hasta el 31 de marzo, redondeando al peso", () => {
    const r = planByTargetDate({
      balanceCents: 750000,
      frequency: "BIWEEKLY",
      startDate: "2026-12-11",
      targetDate: "2027-03-31",
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    // 15 dic, 31 dic, 15 ene, 31 ene, 15 feb, 28 feb, 15 mar, 31 mar = 8 quincenas
    expect(r.plan.payments).toHaveLength(8);
    expect(r.plan.amountPerPeriodCents).toBe(93800); // 7500/8 = 937.5 → $938
    expect(r.plan.amountPerPeriodCents % 100).toBe(0);
    expect(sum(r.plan.payments)).toBe(750000);
    expect(r.plan.endDate).toBe("2027-03-31");
    expect(r.plan.payments.at(-1)!.amountCents).toBe(750000 - 93800 * 7);
  });

  it("si la meta llega antes del primer abono avisa cuándo es el primero", () => {
    const r = planByTargetDate({
      balanceCents: 10000,
      frequency: "WEEKLY",
      startDate: "2026-12-11",
      targetDate: "2026-12-15",
    });
    expect(r).toMatchObject({ ok: false, reason: "TOO_SOON", firstDate: "2026-12-18" });
  });

  it("saldo de centavos: no cobra más de lo que se debe", () => {
    const r = planByTargetDate({
      balanceCents: 50,
      frequency: "MONTHLY",
      startDate: "2026-12-11",
      targetDate: "2027-06-30",
    });
    expect(r.ok && r.plan.payments).toEqual([
      { n: 1, date: "2027-01-11", amountCents: 50, balanceAfterCents: 0 },
    ]);
  });

  it("sin saldo no hay plan", () => {
    expect(
      planByTargetDate({ balanceCents: 0, frequency: "WEEKLY", startDate: "2026-12-11", targetDate: "2027-01-01" }),
    ).toMatchObject({ ok: false, reason: "NO_BALANCE" });
  });

  it("rechaza metas de más de 5 años", () => {
    const r = planByTargetDate({
      balanceCents: 100000,
      frequency: "MONTHLY",
      startDate: "2026-12-11",
      targetDate: "2040-01-01",
    });
    expect(r).toMatchObject({ ok: false, reason: "TOO_LONG" });
  });
});

describe("planByAmount (modo B)", () => {
  it("$500 por semana para $1,700 → 4 abonos, el último de $200", () => {
    const r = planByAmount({
      balanceCents: 170000,
      frequency: "WEEKLY",
      startDate: "2026-12-11",
      amountPerPeriodCents: 50000,
    });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.plan.payments.map((p) => p.amountCents)).toEqual([50000, 50000, 50000, 20000]);
    expect(r.plan.endDate).toBe("2027-01-08");
  });

  it("un abono mayor al saldo se vuelve un solo pago por el saldo", () => {
    const r = planByAmount({ balanceCents: 30000, frequency: "MONTHLY", startDate: "2026-12-11", amountPerPeriodCents: 99999900 });
    expect(r.ok && r.plan.payments).toEqual([{ n: 1, date: "2027-01-11", amountCents: 30000, balanceAfterCents: 0 }]);
  });

  it("monto muy chico → TOO_LONG con el mínimo sugerido", () => {
    const r = planByAmount({ balanceCents: 750000, frequency: "MONTHLY", startDate: "2026-12-11", amountPerPeriodCents: 100 });
    expect(r).toMatchObject({ ok: false, reason: "TOO_LONG", minAmountCents: 12500 });
    // y el mínimo sugerido sí cabe
    expect(
      planByAmount({ balanceCents: 750000, frequency: "MONTHLY", startDate: "2026-12-11", amountPerPeriodCents: 12500 }).ok,
    ).toBe(true);
    expect(MAX_PERIODS.MONTHLY).toBe(60);
  });

  it("rechaza montos inválidos", () => {
    expect(
      planByAmount({ balanceCents: 1000, frequency: "WEEKLY", startDate: "2026-12-11", amountPerPeriodCents: 0 }),
    ).toMatchObject({ ok: false, reason: "INVALID" });
  });
});

describe("planProgress", () => {
  const plan = {
    frequency: "WEEKLY" as const,
    startDate: "2026-12-11",
    amountPerPeriodCents: 50000,
    balanceAtCommitCents: 170000,
  };

  it("antes del primer abono va al corriente y el próximo es el 18 dic", () => {
    expect(planProgress(plan, 0, "2026-12-12")).toMatchObject({
      status: "ON_TRACK",
      expectedCents: 0,
      periodsDue: 0,
      totalPeriods: 4,
      next: { date: "2026-12-18", amountCents: 50000 },
    });
  });

  it("si no abonó en la fecha, va atrasado y el próximo acumula", () => {
    expect(planProgress(plan, 0, "2026-12-20")).toMatchObject({
      status: "BEHIND",
      diffCents: -50000,
      next: { date: "2026-12-25", amountCents: 100000 },
    });
  });

  it("si abonó de más, va adelantado", () => {
    expect(planProgress(plan, 100000, "2026-12-19").status).toBe("AHEAD");
  });

  it("al cubrir el saldo comprometido, está completo", () => {
    expect(planProgress(plan, 170000, "2026-12-19")).toMatchObject({ status: "COMPLETED", next: null });
  });
});
