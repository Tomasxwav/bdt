"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CalendarDays, Coins, Handshake, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Money } from "@/components/brand/money";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDateOnly, type DateOnly } from "@/lib/finance/dates";
import { formatMXN, parseToCents } from "@/lib/finance/money";
import {
  addMonthsClamped,
  firstPaymentDate,
  maxTargetDate,
  planByAmount,
  planByTargetDate,
  type PlanFrequency,
  type PlanMode,
  type PlanOutcome,
} from "@/lib/finance/planner";
import { cn } from "@/lib/utils";
import { planFrequencies, planFrequencyLabels } from "@/lib/validation/schemas";
import { commitPlan } from "@/server/actions/plans";
import { BalanceChart } from "./balance-chart";
import { PlanCalendar } from "./plan-calendar";

const PER_PERIOD = { WEEKLY: "por semana", BIWEEKLY: "por quincena", MONTHLY: "por mes" } as const;
const PREVIEW_ROWS = 6;

export type ExistingPlan = {
  frequency: PlanFrequency;
  amountPerPeriodCents: number;
  endDate: DateOnly;
};

export function Planner({
  token,
  today,
  balanceCents,
  existingPlan,
}: {
  token: string;
  today: DateOnly;
  balanceCents: number;
  existingPlan: ExistingPlan | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [mode, setMode] = useState<PlanMode>("TARGET_DATE");
  const [frequency, setFrequency] = useState<PlanFrequency>(existingPlan?.frequency ?? "BIWEEKLY");
  const [targetDate, setTargetDate] = useState<DateOnly>(() => addMonthsClamped(today, 3));
  const [amountText, setAmountText] = useState(() =>
    String(Math.max(1, Math.ceil(balanceCents / 100 / 6))),
  );
  const [showAll, setShowAll] = useState(false);

  const amountCents = useMemo(() => {
    try {
      return parseToCents(amountText);
    } catch {
      return null;
    }
  }, [amountText]);

  const outcome: PlanOutcome = useMemo(() => {
    if (mode === "TARGET_DATE") {
      return planByTargetDate({ balanceCents, frequency, startDate: today, targetDate });
    }
    if (amountCents === null) {
      return { ok: false, reason: "INVALID", message: "Escribe un monto válido (ej. 500 o 1,250.50)." };
    }
    return planByAmount({ balanceCents, frequency, startDate: today, amountPerPeriodCents: amountCents });
  }, [mode, balanceCents, frequency, today, targetDate, amountCents]);

  const first = firstPaymentDate(today, frequency);
  const maxDate = maxTargetDate(today, frequency);

  function commit() {
    if (!outcome.ok) return;
    startTransition(async () => {
      const r = await commitPlan(
        token,
        mode === "TARGET_DATE"
          ? { mode, frequency, targetDate, expectedBalanceCents: balanceCents }
          : { mode, frequency, amountPerPeriod: amountText, expectedBalanceCents: balanceCents },
      );
      if (!r.ok) {
        toast.error(r.error);
        router.refresh();
        return;
      }
      toast.success("¡Trato hecho! Tomás ya puede ver tu plan.");
      router.push(`/d/${token}`);
    });
  }

  return (
    <div className="mx-auto min-h-dvh w-full max-w-md">
      <header className="flex items-center gap-2 px-3 pt-6 pb-4">
        <Button
          variant="ghost"
          size="icon-lg"
          className="size-11 rounded-full"
          nativeButton={false}
          render={<Link href={`/d/${token}`} aria-label="Volver a mi cuenta" />}
        >
          <ArrowLeft className="size-6" aria-hidden />
        </Button>
        <h1 className="text-xl font-bold tracking-tight">Planea tus pagos</h1>
      </header>

      <section className="px-5">
        <p className="text-sm text-muted-foreground">Saldo a liquidar</p>
        <Money cents={balanceCents} splitCents className="block text-4xl font-bold" />
        {existingPlan && (
          <p className="mt-3 rounded-2xl bg-accent px-4 py-3 text-sm text-accent-foreground">
            Ya tienes un plan: <strong>{formatMXN(existingPlan.amountPerPeriodCents)}</strong>{" "}
            {PER_PERIOD[existingPlan.frequency]} hasta el {formatDateOnly(existingPlan.endDate)}. Si te
            comprometes a uno nuevo, reemplaza al anterior.
          </p>
        )}
      </section>

      {/* ─── Controles ──────────────────────────────────────── */}
      <section className="mt-6 space-y-5 bg-card px-5 py-6">
        <Segmented
          label="¿Cómo quieres planear?"
          value={mode}
          onChange={(v) => setMode(v as PlanMode)}
          options={[
            { value: "TARGET_DATE", label: "Elijo la fecha", icon: <CalendarDays className="size-4" aria-hidden /> },
            { value: "FIXED_AMOUNT", label: "Elijo el abono", icon: <Coins className="size-4" aria-hidden /> },
          ]}
        />

        <Segmented
          label="¿Cada cuándo abonas?"
          value={frequency}
          onChange={(v) => setFrequency(v as PlanFrequency)}
          options={planFrequencies.map((f) => ({ value: f, label: planFrequencyLabels[f] }))}
        />
        <p className="-mt-3 text-xs text-muted-foreground">
          {frequency === "BIWEEKLY" && "Los días 15 y último de cada mes. "}
          Tu primer abono sería el {formatDateOnly(first, "d 'de' MMMM")}.
        </p>

        {mode === "TARGET_DATE" ? (
          <div>
            <label htmlFor="target" className="text-sm font-semibold">
              ¿Para cuándo quieres terminar?
            </label>
            <Input
              id="target"
              type="date"
              className="mt-2"
              value={targetDate}
              min={first}
              max={maxDate}
              onChange={(e) => e.target.value && setTargetDate(e.target.value)}
            />
            <div className="mt-2 flex flex-wrap gap-2">
              {[1, 3, 6, 12].map((months) => {
                const d = addMonthsClamped(today, months);
                return (
                  <button
                    key={months}
                    type="button"
                    onClick={() => setTargetDate(d)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                      targetDate === d ? "border-primary bg-accent text-accent-foreground" : "border-border bg-background",
                    )}
                  >
                    {months === 12 ? "En un año" : months === 1 ? "En un mes" : `En ${months} meses`}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div>
            <label htmlFor="amount" className="text-sm font-semibold">
              ¿Cuánto puedes abonar {PER_PERIOD[frequency]}?
            </label>
            <div className="relative mt-2">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground">$</span>
              <Input
                id="amount"
                inputMode="decimal"
                autoComplete="off"
                className="pl-7 text-lg font-semibold"
                value={amountText}
                onChange={(e) => setAmountText(e.target.value)}
                aria-invalid={!outcome.ok || undefined}
              />
            </div>
          </div>
        )}
      </section>

      {/* ─── Resultado ──────────────────────────────────────── */}
      {outcome.ok ? (
        <>
          <section className="mt-2 bg-card px-5 py-6" aria-live="polite">
            <div className="rounded-3xl bg-primary p-5 text-primary-foreground">
              {mode === "TARGET_DATE" ? (
                <>
                  <p className="text-sm opacity-90">Abonarías</p>
                  <p className="text-3xl font-bold">
                    <Money cents={outcome.plan.amountPerPeriodCents} />{" "}
                    <span className="text-base font-semibold opacity-90">{PER_PERIOD[frequency]}</span>
                  </p>
                </>
              ) : (
                <>
                  <p className="text-sm opacity-90">Terminarías el</p>
                  <p className="text-3xl font-bold capitalize">
                    {formatDateOnly(outcome.plan.endDate, "d MMM yyyy")}
                  </p>
                </>
              )}
              <p className="mt-2 text-sm opacity-90">
                {outcome.plan.payments.length === 1
                  ? `Un solo abono el ${formatDateOnly(outcome.plan.firstDate)}.`
                  : `${outcome.plan.payments.length} abonos, del ${formatDateOnly(outcome.plan.firstDate)} al ${formatDateOnly(outcome.plan.endDate)}.`}
                {outcome.plan.payments.length > 1 &&
                  outcome.plan.payments.at(-1)!.amountCents !== outcome.plan.amountPerPeriodCents &&
                  ` El último es de ${formatMXN(outcome.plan.payments.at(-1)!.amountCents)}.`}
              </p>
            </div>
          </section>

          <section className="mt-2 bg-card px-5 py-6">
            <h2 className="text-lg font-bold">Así baja tu saldo</h2>
            <div className="mt-3">
              <BalanceChart balanceCents={balanceCents} startDate={today} payments={outcome.plan.payments} />
            </div>
          </section>

          <section className="mt-2 bg-card px-5 py-6">
            <h2 className="text-lg font-bold">Calendario de pagos</h2>
            <div className="mt-3">
              <PlanCalendar payments={outcome.plan.payments} today={today} />
            </div>

            <table className="mt-5 w-full text-sm">
              <caption className="sr-only">Abonos del plan</caption>
              <thead>
                <tr className="text-left text-xs text-muted-foreground">
                  <th className="pb-2 font-medium">#</th>
                  <th className="pb-2 font-medium">Fecha</th>
                  <th className="pb-2 text-right font-medium">Abono</th>
                  <th className="pb-2 text-right font-medium">Saldo después</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(showAll ? outcome.plan.payments : outcome.plan.payments.slice(0, PREVIEW_ROWS)).map((p) => (
                  <tr key={p.n}>
                    <td className="py-2.5 text-muted-foreground tabular-nums">{p.n}</td>
                    <td className="py-2.5">{formatDateOnly(p.date)}</td>
                    <td className="py-2.5 text-right font-semibold">
                      <Money cents={p.amountCents} />
                    </td>
                    <td className="py-2.5 text-right text-muted-foreground">
                      <Money cents={p.balanceAfterCents} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {outcome.plan.payments.length > PREVIEW_ROWS && (
              <Button variant="ghost" className="mt-2 w-full" onClick={() => setShowAll((v) => !v)}>
                {showAll ? "Ver menos" : `Ver los ${outcome.plan.payments.length} abonos`}
              </Button>
            )}
          </section>
        </>
      ) : (
        <section className="mt-2 bg-card px-5 py-6" role="alert">
          <p className="font-semibold text-destructive">{outcome.message}</p>
          {outcome.reason === "TOO_SOON" && (
            <Button variant="outline" className="mt-3 rounded-full" onClick={() => setTargetDate(outcome.firstDate)}>
              Terminar el {formatDateOnly(outcome.firstDate)}
            </Button>
          )}
          {outcome.reason === "TOO_LONG" && mode === "FIXED_AMOUNT" && (
            <Button
              variant="outline"
              className="mt-3 rounded-full"
              onClick={() => setAmountText(String(outcome.minAmountCents / 100))}
            >
              Abonar {formatMXN(outcome.minAmountCents)} {PER_PERIOD[frequency]}
            </Button>
          )}
          {outcome.reason === "TOO_LONG" && mode === "TARGET_DATE" && (
            <Button variant="outline" className="mt-3 rounded-full" onClick={() => setTargetDate(outcome.maxDate)}>
              Terminar el {formatDateOnly(outcome.maxDate)}
            </Button>
          )}
        </section>
      )}

      {/* ─── Compromiso ─────────────────────────────────────── */}
      <div className="sticky bottom-0 z-20 mt-2 border-t border-border bg-background/95 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur">
        <div className="mx-auto max-w-md">
          <Button
            size="lg"
            className="h-12 w-full rounded-full text-base"
            disabled={!outcome.ok || pending}
            onClick={commit}
          >
            {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Handshake aria-hidden />}
            {pending ? "Firmando con sangre…" : "Me comprometo a este plan"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Segmented({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string; icon?: React.ReactNode }[];
}) {
  return (
    <fieldset>
      <legend className="text-sm font-semibold">{label}</legend>
      <div className="mt-2 flex gap-1 rounded-full bg-background p-1">
        {options.map((o) => (
          <label
            key={o.value}
            className={cn(
              "flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2 py-2.5 text-sm font-medium transition-colors has-focus-visible:ring-2 has-focus-visible:ring-ring",
              value === o.value ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <input
              type="radio"
              className="sr-only"
              name={label}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
            />
            {o.icon}
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
