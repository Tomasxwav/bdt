import { describe, expect, it } from "vitest";
import { formatMXN, parseToCents, percentOf, sumCents } from "../money";

// Intl usa espacios normales o NBSP según el runtime; normalizamos.
const norm = (s: string) => s.replace(/\s/g, " ");

describe("parseToCents", () => {
  it("convierte montos con y sin decimales", () => {
    expect(parseToCents("300")).toBe(30000);
    expect(parseToCents("99.9")).toBe(9990);
    expect(parseToCents("99.99")).toBe(9999);
  });

  it("acepta signo de pesos, comas y espacios", () => {
    expect(parseToCents("$1,250.50")).toBe(125050);
    expect(parseToCents(" 1 000 ")).toBe(100000);
  });

  it("no sufre errores de punto flotante", () => {
    // 0.29 * 100 = 28.999999999999996 en float
    expect(parseToCents("0.29")).toBe(29);
    expect(parseToCents("1.15")).toBe(115);
  });

  it("rechaza montos inválidos", () => {
    expect(() => parseToCents("")).toThrow(RangeError);
    expect(() => parseToCents("-5")).toThrow(RangeError);
    expect(() => parseToCents("1.234")).toThrow(RangeError);
    expect(() => parseToCents("abc")).toThrow(RangeError);
  });
});

describe("formatMXN", () => {
  it("formatea en es-MX con dos decimales", () => {
    expect(norm(formatMXN(440657))).toBe("$4,406.57");
    expect(norm(formatMXN(0))).toBe("$0.00");
    expect(norm(formatMXN(5))).toBe("$0.05");
  });

  it("rechaza valores que no son centavos enteros", () => {
    expect(() => formatMXN(1.5)).toThrow(RangeError);
  });
});

describe("sumCents", () => {
  it("suma enteros exactos", () => {
    expect(sumCents([10, 20, 30])).toBe(60);
    expect(sumCents([])).toBe(0);
  });
});

describe("percentOf", () => {
  it("calcula porcentaje con un decimal y lo acota a 0–100", () => {
    expect(percentOf(1, 3)).toBe(33.3);
    expect(percentOf(500, 1000)).toBe(50);
    expect(percentOf(2000, 1000)).toBe(100);
    expect(percentOf(100, 0)).toBe(0);
  });
});
