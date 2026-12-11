import Decimal from "decimal.js";

/** Centavos: entero seguro. Todo el dinero de BDT viaja así. */
export type Cents = number;

const MXN = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function assertCents(value: number): asserts value is Cents {
  if (!Number.isSafeInteger(value)) {
    throw new RangeError(`Monto inválido en centavos: ${value}`);
  }
}

/**
 * Convierte texto capturado por el usuario ("1,250.5", "$300", "99.99") a
 * centavos. Lanza si no es un monto válido con máximo 2 decimales.
 */
export function parseToCents(input: string): Cents {
  const clean = input.replace(/[\s$,]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) {
    throw new RangeError(`Monto inválido: "${input}"`);
  }
  const cents = new Decimal(clean).times(100).toNumber();
  assertCents(cents);
  return cents;
}

/** Centavos a pesos como Decimal (para cálculos, nunca para guardar). */
export function centsToDecimal(cents: Cents): Decimal {
  assertCents(cents);
  return new Decimal(cents).dividedBy(100);
}

/** $1,234.56 en formato es-MX. */
export function formatMXN(cents: Cents): string {
  return MXN.format(centsToDecimal(cents).toNumber());
}

export function sumCents(values: readonly Cents[]): Cents {
  const total = values.reduce((acc, v) => {
    assertCents(v);
    return acc.plus(v);
  }, new Decimal(0));
  const result = total.toNumber();
  assertCents(result);
  return result;
}

/** Porcentaje 0–100 (redondeado a 1 decimal) de part sobre total. */
export function percentOf(part: Cents, total: Cents): number {
  assertCents(part);
  assertCents(total);
  if (total <= 0) return 0;
  const pct = new Decimal(part).dividedBy(total).times(100);
  return Decimal.min(100, Decimal.max(0, pct)).toDecimalPlaces(1).toNumber();
}
