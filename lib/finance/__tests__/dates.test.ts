import { describe, expect, it } from "vitest";
import { formatDateOnly, fromDateOnly, isDateOnly, toDateOnly, todayDateOnly } from "../dates";

describe("DateOnly", () => {
  it("valida fechas reales", () => {
    expect(isDateOnly("2026-12-11")).toBe(true);
    expect(isDateOnly("2026-02-30")).toBe(false);
    expect(isDateOnly("11/12/2026")).toBe(false);
  });

  it("ida y vuelta con columnas @db.Date (medianoche UTC)", () => {
    const d = fromDateOnly("2026-12-08");
    expect(d.toISOString()).toBe("2026-12-08T00:00:00.000Z");
    expect(toDateOnly(d)).toBe("2026-12-08");
  });

  it("hoy se calcula en hora de México, no en UTC", () => {
    // 11 dic 03:00 UTC = 10 dic 21:00 en CDMX
    expect(todayDateOnly(new Date("2026-12-11T03:00:00Z"))).toBe("2026-12-10");
    expect(todayDateOnly(new Date("2026-12-11T18:00:00Z"))).toBe("2026-12-11");
  });

  it("formatea en español sin recorrer el día", () => {
    expect(formatDateOnly("2026-12-08")).toBe("8 dic 2026");
    expect(formatDateOnly("2026-01-01", "d 'de' MMMM")).toBe("1 de enero");
  });
});
