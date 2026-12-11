import {
  AlertTriangle,
  ArrowDownLeft,
  CalendarCheck,
  CalendarClock,
  CalendarRange,
  ListChecks,
  PartyPopper,
  ReceiptText,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { DebtStatusBadge } from "@/components/brand/debt-status-badge";
import { initialsOf } from "@/components/brand/initials";
import { Logo } from "@/components/brand/logo";
import { Money } from "@/components/brand/money";
import { PlanProgressDetails, PlanStatusBadge } from "@/components/brand/plan-progress";
import { ProgressBar } from "@/components/brand/progress-bar";
import { formatDateOnly } from "@/lib/finance/dates";
import { cn } from "@/lib/utils";
import { paymentMethodLabels } from "@/lib/validation/schemas";
import type { DebtorView } from "@/server/queries/debtor";
import { InstallHint } from "@/components/pwa/install-hint";
import { AmountsPrivacy, HideAmountsButton } from "./amounts-privacy";
import { Celebration } from "./celebration";


export function DebtorHome({ view }: { view: DebtorView }) {
  const { summary, motivation } = view;
  const settled = motivation.tier === "settled";
  const payable = summary.totalCents - summary.forgivenCents;
  const planHref = `/d/${view.token}/plan`;
  const nextPayment = view.activePlan?.progress.next ?? null;

  return (
    <AmountsPrivacy>
      {settled && <Celebration />}
      <div className="mx-auto min-h-dvh w-full max-w-md bg-background">
        {/* ─── Encabezado ─────────────────────────────────────── */}
        <header className="flex items-center gap-3 px-5 pt-8 pb-5">
          <span className="relative flex size-14 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-bold text-primary-foreground">
            {initialsOf(view.fullName)}
            <span className="absolute -top-0.5 -right-0.5 size-4 rounded-full border-2 border-background bg-gold" aria-hidden />
          </span>
          <h1 className="flex-1 truncate text-2xl font-bold tracking-tight">
            Hola, <span className="text-primary">{view.displayName}</span>
          </h1>
          <HideAmountsButton />
        </header>

        {/* ─── Tarjetas de ánimo ──────────────────────────────── */}
        <div className="flex snap-x gap-3 overflow-x-auto px-5 pb-6 [scrollbar-width:none]">
          <article
            className={cn(
              "w-[78%] shrink-0 snap-start rounded-3xl p-5",
              settled ? "bg-gold text-gold-foreground" : "bg-primary text-primary-foreground",
            )}
          >
            {settled ? <PartyPopper className="size-8" aria-hidden /> : <Sparkles className="size-8 opacity-90" aria-hidden />}
            <p className="mt-4 font-bold leading-snug">{motivation.title}</p>
            <p className="mt-1 text-sm leading-snug opacity-90">{motivation.message}</p>
          </article>

          {motivation.overdueNote ? (
            <article className="w-[78%] shrink-0 snap-start rounded-3xl bg-card p-5">
              <AlertTriangle className="size-8 text-destructive" aria-hidden />
              <p className="mt-4 font-bold leading-snug text-destructive">Ojo con las fechas</p>
              <p className="mt-1 text-sm leading-snug text-muted-foreground">{motivation.overdueNote}</p>
            </article>
          ) : (
            !settled &&
            (nextPayment ? (
              <a href="#plan" className="w-[78%] shrink-0 snap-start rounded-3xl bg-card p-5">
                <CalendarCheck className="size-8 text-primary" aria-hidden />
                <p className="mt-4 font-bold leading-snug text-primary">
                  Próximo abono: {formatDateOnly(nextPayment.date, "d 'de' MMMM")}
                </p>
                <p className="mt-1 text-sm leading-snug text-muted-foreground">
                  <Money cents={nextPayment.amountCents} className="font-semibold text-foreground" /> según tu plan. Tú puedes.
                </p>
              </a>
            ) : (
              <Link href={planHref} className="w-[78%] shrink-0 snap-start rounded-3xl bg-card p-5">
                <CalendarRange className="size-8 text-primary" aria-hidden />
                <p className="mt-4 font-bold leading-snug text-primary">Arma tu plan de pago</p>
                <p className="mt-1 text-sm leading-snug text-muted-foreground">
                  Calcula cuánto abonar y cuándo terminas. Tomás lo va a apreciar.
                </p>
              </Link>
            ))
          )}
        </div>

        {/* ─── Saldo ──────────────────────────────────────────── */}
        <section className="bg-card px-5 pt-7 pb-6">
          <h2 className="text-xl font-bold">Tu cuenta con Tomás</h2>
          <p className="mt-4 text-sm text-muted-foreground">{settled ? "Saldo" : "Saldo pendiente"}</p>
          <Money cents={summary.remainingCents} splitCents className="mt-0.5 block text-[2.75rem] leading-tight font-bold" />
          {payable > 0 && (
            <>
              <ProgressBar value={summary.progressPct} className="mt-4 h-2.5" label="Avance de pago" />
              <p className="mt-2 text-sm text-muted-foreground">
                Llevas <Money cents={summary.paidCents} className="font-semibold text-foreground" /> de{" "}
                <Money cents={payable} /> · {summary.progressPct}%
              </p>
            </>
          )}

          <nav aria-label="Accesos rápidos" className="mt-7 flex justify-between gap-2 text-center">
            <QuickAction href="#deudas" icon={<ListChecks className="size-6" />} label="Mis deudas" />
            <QuickAction href="#movimientos" icon={<ReceiptText className="size-6" />} label="Movimientos" badge={view.payments.length ? String(view.payments.length) : undefined} />
            {!settled && (
              <QuickAction
                href={planHref}
                icon={<CalendarRange className="size-6" />}
                label={view.activePlan ? "Mi plan" : "Planear pagos"}
                badge={view.activePlan ? undefined : "Nuevo"}
              />
            )}
          </nav>
        </section>

        <InstallHint />

        {/* ─── Plan comprometido ──────────────────────────────── */}
        {view.activePlan && !settled && (
          <section id="plan" className="mt-2 scroll-mt-4 bg-card px-5 py-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CalendarCheck className="size-5 text-primary" aria-hidden />
                <h2 className="text-lg font-bold">Tu plan</h2>
              </div>
              <PlanStatusBadge status={view.activePlan.progress.status} />
            </div>
            <div className="mt-3">
              <PlanProgressDetails plan={view.activePlan} you />
            </div>
            <Link href={planHref} className="mt-4 inline-block text-sm font-semibold text-primary underline-offset-4 hover:underline">
              Cambiar mi plan
            </Link>
          </section>
        )}

        {/* ─── Deudas ─────────────────────────────────────────── */}
        <section id="deudas" className="mt-2 scroll-mt-4 bg-card px-5 py-6">
          <h2 className="text-lg font-bold">Mis deudas</h2>
          {view.debts.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No tienes deudas registradas.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {view.debts.map((d) => (
                <li key={d.id} className="rounded-3xl bg-background p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{d.concept}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Desde el {formatDateOnly(d.lentAt)}
                        {d.dueDate && d.balance.remainingCents > 0 && (
                          <span className={cn(d.balance.status === "OVERDUE" && "font-semibold text-destructive")}>
                            {" · "}
                            <CalendarClock className="inline size-3.5 align-[-2px]" aria-hidden /> límite{" "}
                            {formatDateOnly(d.dueDate)}
                          </span>
                        )}
                      </p>
                    </div>
                    <DebtStatusBadge status={d.balance.status} />
                  </div>
                  <div className="mt-3 flex items-end justify-between">
                    <Money cents={d.balance.remainingCents} className="text-xl font-bold" />
                    <span className="text-xs text-muted-foreground">
                      de <Money cents={d.balance.amountCents} />
                    </span>
                  </div>
                  <ProgressBar value={d.balance.progressPct} className="mt-2" label={`Avance de ${d.concept}`} />
                  {d.balance.forgivenCents > 0 && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Tomás te perdonó <Money cents={d.balance.forgivenCents} />. Dale las gracias.
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ─── Movimientos ────────────────────────────────────── */}
        <section id="movimientos" className="mt-2 scroll-mt-4 bg-card px-5 py-6">
          <h2 className="text-lg font-bold">Movimientos</h2>
          {view.payments.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              Aquí aparecerán tus abonos. El primero se siente bonito.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-border">
              {view.payments.map((p) => (
                <li key={p.id} className="flex items-center gap-3 py-3.5">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                    <ArrowDownLeft className="size-5" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">Abono · {paymentMethodLabels[p.method].toLowerCase()}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {formatDateOnly(p.paidAt)} · {p.concept}
                    </p>
                  </div>
                  <span className="text-sm font-bold text-primary">
                    −<Money cents={p.amountCents} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ─── Pie estilo "última sesión" ─────────────────────── */}
        <footer className="px-5 pt-6 pb-10">
          <div className="rounded-3xl bg-ink px-6 py-5 text-white">
            <p className="font-bold">{view.fullName}</p>
            <p className="mt-0.5 text-sm text-white/80">
              {view.lastPaymentAt
                ? `Último abono: ${formatDateOnly(view.lastPaymentAt, "d MMM yyyy").toUpperCase()}`
                : "Sin abonos todavía"}
            </p>
          </div>
          <div className="mt-6 flex flex-col items-center gap-2 text-center">
            <Logo size={28} />
            <p className="text-xs text-muted-foreground">
              BDT no cobra intereses. Solo cobra.
            </p>
          </div>
        </footer>
      </div>
    </AmountsPrivacy>
  );
}

function QuickAction({
  href,
  icon,
  label,
  badge,
  disabled,
}: {
  href?: string;
  icon: React.ReactNode;
  label: string;
  badge?: string;
  disabled?: boolean;
}) {
  const content = (
    <>
      <span className="relative mx-auto flex size-16 items-center justify-center rounded-full bg-background">
        {icon}
        {badge && (
          <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-md bg-gold px-1.5 text-[11px] font-bold whitespace-nowrap text-gold-foreground">
            {badge}
          </span>
        )}
      </span>
      <span className="mt-3 block text-sm leading-tight font-medium">{label}</span>
    </>
  );
  if (disabled || !href) {
    return (
      <div className="flex-1 opacity-70" aria-disabled>
        {content}
      </div>
    );
  }
  return (
    <a href={href} className="flex-1 rounded-2xl transition-opacity hover:opacity-80">
      {content}
    </a>
  );
}
