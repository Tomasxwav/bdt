import { z } from "zod";
import { isDateOnly } from "@/lib/finance/dates";
import { parseToCents } from "@/lib/finance/money";

// Esquemas compartidos por los formularios (cliente) y las Server Actions
// (servidor). El servidor SIEMPRE vuelve a validar.

const MAX_CENTS = 100_000_000_00; // $100 millones: tope de cordura

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Máximo ${max} caracteres`)
    .transform((v) => (v === "" ? null : v));

export const moneyField = z
  .string()
  .trim()
  .min(1, "Escribe un monto")
  .transform((value, ctx) => {
    try {
      const cents = parseToCents(value);
      if (cents <= 0) {
        ctx.addIssue({ code: "custom", message: "El monto debe ser mayor a cero" });
        return z.NEVER;
      }
      if (cents > MAX_CENTS) {
        ctx.addIssue({ code: "custom", message: "Ese monto es demasiado grande" });
        return z.NEVER;
      }
      return cents;
    } catch {
      ctx.addIssue({ code: "custom", message: "Monto inválido (ej. 1500 o 1,500.50)" });
      return z.NEVER;
    }
  });

export const dateField = z
  .string()
  .trim()
  .refine(isDateOnly, "Fecha inválida");

const optionalDateField = z
  .string()
  .trim()
  .refine((v) => v === "" || isDateOnly(v), "Fecha inválida")
  .transform((v) => (v === "" ? null : v));

export const idField = z.string().trim().min(1).max(64);

// ─── Deudor ────────────────────────────────────────────────────────────────

export const debtorSchema = z.object({
  name: z.string().trim().min(2, "Escribe el nombre").max(80, "Máximo 80 caracteres"),
  nickname: optionalText(40),
  phone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[^\d+]/g, ""))
    .refine((v) => v === "" || /^\+?\d{10,15}$/.test(v), "Teléfono de 10 dígitos (o con lada)")
    .transform((v) => (v === "" ? null : v)),
  notes: optionalText(500),
});
export type DebtorFormInput = z.input<typeof debtorSchema>;
export type DebtorData = z.output<typeof debtorSchema>;

export const pinSchema = z.object({
  pin: z.string().regex(/^\d{4}$/, "El PIN son 4 dígitos"),
});

// ─── Deuda ─────────────────────────────────────────────────────────────────

export const debtSchema = z
  .object({
    concept: z.string().trim().min(2, "¿De qué es la deuda?").max(80, "Máximo 80 caracteres"),
    amount: moneyField,
    lentAt: dateField,
    dueDate: optionalDateField,
    notes: optionalText(500),
  })
  .refine((d) => d.dueDate === null || d.dueDate >= d.lentAt, {
    path: ["dueDate"],
    message: "La fecha límite no puede ser antes del préstamo",
  });
export type DebtFormInput = z.input<typeof debtSchema>;
export type DebtData = z.output<typeof debtSchema>;

// ─── Abono ─────────────────────────────────────────────────────────────────

export const paymentMethods = ["CASH", "TRANSFER", "OTHER"] as const;
export const paymentMethodLabels: Record<(typeof paymentMethods)[number], string> = {
  CASH: "Efectivo",
  TRANSFER: "Transferencia",
  OTHER: "Otro",
};

export const paymentSchema = z.object({
  amount: moneyField,
  paidAt: dateField,
  method: z.enum(paymentMethods, "Elige un método"),
  note: optionalText(200),
});
export type PaymentFormInput = z.input<typeof paymentSchema>;
export type PaymentData = z.output<typeof paymentSchema>;

// ─── Plan de pago (lo manda el deudor desde su link) ───────────────────────

export const planFrequencies = ["WEEKLY", "BIWEEKLY", "MONTHLY"] as const;

export const planFrequencyLabels: Record<(typeof planFrequencies)[number], string> = {
  WEEKLY: "Semanal",
  BIWEEKLY: "Quincenal",
  MONTHLY: "Mensual",
};

const planBase = {
  frequency: z.enum(planFrequencies),
  /** Saldo con el que el cliente calculó; si cambió, se pide revisar. */
  expectedBalanceCents: z.number().int().nonnegative(),
};

export const planCommitSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("TARGET_DATE"), targetDate: dateField, ...planBase }),
  z.object({ mode: z.literal("FIXED_AMOUNT"), amountPerPeriod: moneyField, ...planBase }),
]);

export type PlanCommitInput = z.input<typeof planCommitSchema>;
