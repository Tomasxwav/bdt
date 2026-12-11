import { CheckCircle2, Clock, Rocket, TriangleAlert } from "lucide-react";
import { formatDateOnly, type DateOnly } from "@/lib/finance/dates";
import type { PlanFrequency, PlanProgress, PlanProgressStatus } from "@/lib/finance/planner";
import { cn } from "@/lib/utils";
import { Money } from "./money";
import { ProgressBar } from "./progress-bar";

export const PER_PERIOD: Record<PlanFrequency, string> = {
  WEEKLY: "por semana",
  BIWEEKLY: "por quincena",
  MONTHLY: "por mes",
};

const STATUS: Record<PlanProgressStatus, { label: string; icon: typeof Clock; className: string }> = {
  ON_TRACK: { label: "Al corriente", icon: Clock, className: "bg-accent text-accent-foreground" },
  AHEAD: { label: "Adelantado", icon: Rocket, className: "bg-accent text-accent-foreground" },
  BEHIND: { label: "Atrasado", icon: TriangleAlert, className: "bg-destructive/10 text-destructive" },
  COMPLETED: { label: "Plan cumplido", icon: CheckCircle2, className: "bg-gold text-gold-foreground" },
};

export function PlanStatusBadge({ status }: { status: PlanProgressStatus }) {
  const s = STATUS[status];
  const Icon = s.icon;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold", s.className)}>
      <Icon className="size-3.5" aria-hidden />
      {s.label}
    </span>
  );
}

/** Resumen de un plan comprometido. `you` cambia la redacción (deudor vs. admin). */
export function PlanProgressDetails({
  plan,
  you,
}: {
  plan: {
    frequency: PlanFrequency;
    amountPerPeriodCents: number;
    balanceAtCommitCents: number;
    startDate: DateOnly;
    endDate: DateOnly;
    progress: PlanProgress;
  };
  you: boolean;
}) {
  const { progress } = plan;
  const pct = plan.balanceAtCommitCents > 0 ? (progress.paidCents / plan.balanceAtCommitCents) * 100 : 0;

  return (
    <div>
      <p className="text-sm">
        {you ? "Te comprometiste a abonar" : "Se comprometió a abonar"}{" "}
        <Money cents={plan.amountPerPeriodCents} className="font-bold" /> {PER_PERIOD[plan.frequency]} hasta el{" "}
        {formatDateOnly(plan.endDate)}.
      </p>

      <ProgressBar value={pct} className="mt-3" label="Avance del plan" />
      <p className="mt-1.5 text-xs text-muted-foreground">
        <Money cents={progress.paidCents} className="font-semibold text-foreground" /> de{" "}
        <Money cents={plan.balanceAtCommitCents} /> desde el {formatDateOnly(plan.startDate)} ·{" "}
        {progress.periodsDue} de {progress.totalPeriods} fechas ya pasaron
      </p>

      {progress.status === "BEHIND" && (
        <p className="mt-3 text-sm font-medium text-destructive">
          {you ? "Vas atrasado por" : "Va atrasado por"} <Money cents={-progress.diffCents} />.
        </p>
      )}
      {progress.next && progress.next.amountCents > 0 && (
        <p className="mt-2 text-sm">
          Próximo abono: <strong>{formatDateOnly(progress.next.date, "d 'de' MMMM")}</strong> ·{" "}
          <Money cents={progress.next.amountCents} className="font-bold" />
        </p>
      )}
      {progress.status === "AHEAD" && (
        <p className="mt-2 text-sm text-muted-foreground">
          {you ? "Vas adelantado" : "Va adelantado"} por <Money cents={progress.diffCents} />.
          {you && " Tomás está impresionado."}
        </p>
      )}
    </div>
  );
}
