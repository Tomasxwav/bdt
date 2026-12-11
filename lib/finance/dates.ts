import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";

/**
 * Fecha sin hora, "YYYY-MM-DD". Es como se guardan las columnas @db.Date y
 * evita sorpresas de zona horaria (Postgres devuelve medianoche UTC, que en
 * México se vería como el día anterior).
 */
export type DateOnly = string;

export const APP_TIME_ZONE = "America/Mexico_City";

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isDateOnly(value: string): value is DateOnly {
  if (!DATE_ONLY_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

/** Date de una columna @db.Date (medianoche UTC) → "YYYY-MM-DD". */
export function toDateOnly(date: Date): DateOnly {
  return date.toISOString().slice(0, 10);
}

/** "YYYY-MM-DD" → Date a medianoche UTC, para guardar en @db.Date. */
export function fromDateOnly(value: DateOnly): Date {
  if (!isDateOnly(value)) throw new RangeError(`Fecha inválida: "${value}"`);
  return new Date(`${value}T00:00:00Z`);
}

/** Hoy en la zona horaria de la app (México), como "YYYY-MM-DD". */
export function todayDateOnly(now: Date = new Date(), timeZone = APP_TIME_ZONE): DateOnly {
  // en-CA formatea como YYYY-MM-DD
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Formatea un DateOnly en español: "8 dic 2026" por defecto. */
export function formatDateOnly(value: DateOnly, pattern = "d MMM yyyy"): string {
  // parseISO de "YYYY-MM-DD" da medianoche LOCAL: el día no se recorre.
  return format(parseISO(value), pattern, { locale: es }).replace(".", "");
}
