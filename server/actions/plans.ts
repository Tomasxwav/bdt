"use server";

import { db } from "@/lib/db";
import { fromDateOnly, todayDateOnly } from "@/lib/finance/dates";
import { formatMXN } from "@/lib/finance/money";
import { planByAmount, planByTargetDate } from "@/lib/finance/planner";
import { rateLimit } from "@/lib/rate-limit";
import { planCommitSchema, type PlanCommitInput } from "@/lib/validation/schemas";
import { getDebtorView, resolveDebtorAccess } from "@/server/queries/debtor";
import { fail, fromZodError, ok, type ActionResult } from "./result";
import { revalidateAll } from "./revalidate";

/**
 * El deudor se compromete a un plan. Todo se recalcula aquí con el saldo y la
 * fecha del servidor: del cliente solo se toman la frecuencia y el objetivo.
 */
export async function commitPlan(
  token: string,
  input: PlanCommitInput,
): Promise<ActionResult<{ endDate: string; amountPerPeriodCents: number }>> {
  const access = await resolveDebtorAccess(String(token));
  if (access.status === "not-found") return fail("Este link ya no es válido.");
  if (access.status === "locked") return fail("Tu sesión expiró. Vuelve a escribir tu PIN.");

  const parsed = planCommitSchema.safeParse(input);
  if (!parsed.success) return fromZodError(parsed.error);
  const data = parsed.data;

  const limited = await rateLimit(`plan:${access.access.id}`, { limit: 10, windowSeconds: 60 * 60 });
  if (!limited.ok) return fail("Ya cambiaste de plan muchas veces. Inténtalo más tarde.");

  const view = await getDebtorView(access.access.accessToken);
  if (view.status !== "ok") return fail("No pudimos leer tu cuenta. Recarga la página.");
  const balanceCents = view.view.summary.remainingCents;

  if (balanceCents !== data.expectedBalanceCents) {
    return fail(
      `Tu saldo cambió a ${formatMXN(balanceCents)} mientras planeabas. Revisa el plan otra vez.`,
    );
  }

  const startDate = todayDateOnly();
  const outcome =
    data.mode === "TARGET_DATE"
      ? planByTargetDate({ balanceCents, frequency: data.frequency, startDate, targetDate: data.targetDate })
      : planByAmount({ balanceCents, frequency: data.frequency, startDate, amountPerPeriodCents: data.amountPerPeriod });

  if (!outcome.ok) {
    const field = data.mode === "TARGET_DATE" ? "targetDate" : "amountPerPeriod";
    return fail(outcome.message, { [field]: outcome.message });
  }
  const { plan } = outcome;

  // Un solo plan activo por deudor: el nuevo reemplaza al anterior.
  await db.$transaction([
    db.paymentPlan.updateMany({ where: { debtorId: access.access.id, active: true }, data: { active: false } }),
    db.paymentPlan.create({
      data: {
        debtorId: access.access.id,
        mode: data.mode,
        frequency: plan.frequency,
        amountPerPeriodCents: plan.amountPerPeriodCents,
        balanceAtCommitCents: plan.balanceCents,
        startDate: fromDateOnly(plan.startDate),
        endDate: fromDateOnly(plan.endDate),
      },
    }),
  ]);

  revalidateAll();
  return ok({ endDate: plan.endDate, amountPerPeriodCents: plan.amountPerPeriodCents });
}
