import { describe, expect, it } from "vitest";
import { getMotivation, motivationTier } from "../milestones";

describe("motivationTier", () => {
  it.each([
    [0, "start"],
    [0.1, "warming"],
    [24.9, "warming"],
    [25, "quarter"],
    [49.9, "quarter"],
    [50, "half"],
    [74.9, "half"],
    [75, "three-quarters"],
    [89.9, "three-quarters"],
    [90, "almost"],
    [99.9, "almost"],
    [100, "settled"],
  ] as const)("%s%% → %s", (pct, tier) => {
    expect(motivationTier(pct, false, true)).toBe(tier);
  });

  it("sin deudas es 'none' y liquidado gana siempre", () => {
    expect(motivationTier(0, false, false)).toBe("none");
    expect(motivationTier(40, true, true)).toBe("settled");
  });
});

describe("getMotivation", () => {
  it("al 50% usa el mensaje de que Tomás ya te habla", () => {
    const m = getMotivation({ progressPct: 50, settled: false, hasDebts: true, overdueDebts: 0 });
    expect(m.message).toContain("volviendo a hablar");
    expect(m.overdueNote).toBeNull();
  });

  it("agrega aviso si hay deudas vencidas (singular y plural)", () => {
    expect(
      getMotivation({ progressPct: 10, settled: false, hasDebts: true, overdueDebts: 1 }).overdueNote,
    ).toContain("una deuda vencida");
    expect(
      getMotivation({ progressPct: 10, settled: false, hasDebts: true, overdueDebts: 2 }).overdueNote,
    ).toContain("2 deudas vencidas");
  });

  it("no regaña a quien ya liquidó", () => {
    expect(
      getMotivation({ progressPct: 100, settled: true, hasDebts: true, overdueDebts: 1 }).overdueNote,
    ).toBeNull();
  });
});
