import { describe, expect, it } from "vitest";
import { computeDebtBalance, maxPaymentCents, summarizeDebts, type DebtLike } from "../balance";

const TODAY = "2026-12-11";

const debt = (over: Partial<DebtLike> = {}): DebtLike => ({
  amountCents: 100000,
  dueDate: null,
  forgiven: false,
  payments: [],
  ...over,
});

describe("computeDebtBalance", () => {
  it("deuda sin abonos queda completa y activa", () => {
    const b = computeDebtBalance(debt(), TODAY);
    expect(b).toMatchObject({ paidCents: 0, remainingCents: 100000, progressPct: 0, status: "ACTIVE" });
  });

  it("resta los abonos y calcula el avance", () => {
    const b = computeDebtBalance(
      debt({ payments: [{ amountCents: 25000 }, { amountCents: 25000 }] }),
      TODAY,
    );
    expect(b.paidCents).toBe(50000);
    expect(b.remainingCents).toBe(50000);
    expect(b.progressPct).toBe(50);
  });

  it("queda PAID cuando los abonos cubren el monto", () => {
    const b = computeDebtBalance(debt({ payments: [{ amountCents: 100000 }] }), TODAY);
    expect(b.status).toBe("PAID");
    expect(b.remainingCents).toBe(0);
    expect(b.progressPct).toBe(100);
  });

  it("nunca da saldo negativo aunque se haya abonado de más", () => {
    const b = computeDebtBalance(debt({ payments: [{ amountCents: 120000 }] }), TODAY);
    expect(b.remainingCents).toBe(0);
    expect(b.status).toBe("PAID");
  });

  it("marca OVERDUE solo si la fecha límite ya pasó y hay saldo", () => {
    expect(computeDebtBalance(debt({ dueDate: "2026-12-10" }), TODAY).status).toBe("OVERDUE");
    expect(computeDebtBalance(debt({ dueDate: TODAY }), TODAY).status).toBe("ACTIVE");
    expect(
      computeDebtBalance(debt({ dueDate: "2026-01-01", payments: [{ amountCents: 100000 }] }), TODAY)
        .status,
    ).toBe("PAID");
  });

  it("una deuda perdonada deja de sumar saldo y su avance es sobre lo pagable", () => {
    const b = computeDebtBalance(
      debt({ forgiven: true, payments: [{ amountCents: 40000 }] }),
      TODAY,
    );
    expect(b).toMatchObject({
      paidCents: 40000,
      forgivenCents: 60000,
      remainingCents: 0,
      progressPct: 100,
      status: "FORGIVEN",
    });
  });

  it("perdonar una deuda ya pagada la deja como PAID", () => {
    const b = computeDebtBalance(debt({ forgiven: true, payments: [{ amountCents: 100000 }] }), TODAY);
    expect(b.status).toBe("PAID");
    expect(b.forgivenCents).toBe(0);
  });
});

describe("summarizeDebts", () => {
  it("suma varias deudas", () => {
    const s = summarizeDebts([
      computeDebtBalance(debt({ amountCents: 320000, payments: [{ amountCents: 170000 }] }), TODAY),
      computeDebtBalance(debt({ amountCents: 600000, dueDate: "2026-11-30" }), TODAY),
    ]);
    expect(s).toMatchObject({
      totalCents: 920000,
      paidCents: 170000,
      remainingCents: 750000,
      progressPct: 18.5,
      openDebts: 2,
      overdueDebts: 1,
      settled: false,
    });
  });

  it("settled solo cuando hubo deudas y ya no queda saldo", () => {
    expect(summarizeDebts([]).settled).toBe(false);
    expect(summarizeDebts([]).progressPct).toBe(0);
    const s = summarizeDebts([
      computeDebtBalance(debt({ payments: [{ amountCents: 100000 }] }), TODAY),
    ]);
    expect(s.settled).toBe(true);
    expect(s.progressPct).toBe(100);
  });
});

describe("maxPaymentCents", () => {
  it("es lo que falta por pagar", () => {
    expect(maxPaymentCents(debt({ payments: [{ amountCents: 30000 }] }))).toBe(70000);
  });
  it("es 0 si está perdonada o pagada", () => {
    expect(maxPaymentCents(debt({ forgiven: true }))).toBe(0);
    expect(maxPaymentCents(debt({ payments: [{ amountCents: 100000 }] }))).toBe(0);
  });
});
