import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarCheck, Phone } from "lucide-react";
import { DebtorLedger } from "@/components/admin/debtor-ledger";
import { DebtorMenu } from "@/components/admin/debtor-menu";
import { ShareCard } from "@/components/admin/share-card";
import { Money } from "@/components/brand/money";
import { PlanProgressDetails, PlanStatusBadge } from "@/components/brand/plan-progress";
import { ProgressBar } from "@/components/brand/progress-bar";
import { Skeleton } from "@/components/ui/skeleton";
import { APP_TIME_ZONE } from "@/lib/finance/dates";
import { getDebtorDetail, type PlanDetail } from "@/server/queries/admin";

export const metadata: Metadata = { title: "Deudor" };

export default function DebtorPage({ params }: PageProps<"/admin/deudores/[id]">) {
  return (
    <div className="space-y-4">
      <Link
        href="/admin/deudores"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Deudores
      </Link>
      <Suspense fallback={<DetailSkeleton />}>
        <DebtorDetailView params={params} />
      </Suspense>
    </div>
  );
}

async function DebtorDetailView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const d = await getDebtorDetail(id);
  if (!d) notFound();
  const displayName = d.nickname ?? d.name.split(" ")[0];

  return (
    <div className="space-y-4">
      <section className="rounded-3xl bg-primary p-6 text-primary-foreground">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold">{d.nickname ?? d.name}</h1>
            <p className="truncate text-sm opacity-80">
              {d.nickname ? d.name : null}
              {d.phone && (
                <span className="ml-1 inline-flex items-center gap-1">
                  {d.nickname && "· "}
                  <Phone className="size-3" aria-hidden />
                  {d.phone}
                </span>
              )}
            </p>
          </div>
          <div className="-mt-1 -mr-2 text-primary-foreground [&_button:hover]:bg-white/10">
            <DebtorMenu debtorId={d.id} name={d.nickname ?? d.name} />
          </div>
        </div>
        <p className="mt-5 text-sm opacity-80">{d.summary.settled ? "Liquidado" : "Saldo pendiente"}</p>
        <Money cents={d.summary.remainingCents} splitCents className="block text-4xl font-bold" />
        <ProgressBar tone="inverse" value={d.summary.progressPct} className="mt-4" label="Avance total" />
        <p className="mt-2 text-xs opacity-80">
          {d.summary.progressPct}% pagado · abonado <Money cents={d.summary.paidCents} className="font-semibold" /> de{" "}
          <Money cents={d.summary.totalCents - d.summary.forgivenCents} />
        </p>
      </section>

      {d.notes && <p className="rounded-3xl bg-card p-4 text-sm text-muted-foreground">{d.notes}</p>}

      <PlanCard plan={d.activePlan} />

      <DebtorLedger debtorId={d.id} debts={d.debts} payments={d.payments} />

      <ShareCard
        debtorId={d.id}
        displayName={displayName}
        phone={d.phone}
        accessToken={d.accessToken}
        hasPin={d.hasPin}
      />
    </div>
  );
}

function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("es-MX", { timeZone: APP_TIME_ZONE, dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}

function PlanCard({ plan }: { plan: PlanDetail | null }) {
  return (
    <section className="rounded-3xl bg-card p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <CalendarCheck className="size-5 text-primary" aria-hidden />
          <h2 className="font-bold">Plan de pago</h2>
        </div>
        {plan && <PlanStatusBadge status={plan.progress.status} />}
      </div>
      {plan ? (
        <div className="mt-3">
          <PlanProgressDetails plan={plan} you={false} />
          <p className="mt-3 text-xs text-muted-foreground">
            Lo armó el {formatDateTime(plan.createdAt)} con un saldo de <Money cents={plan.balanceAtCommitCents} />.
            Si le agregas deudas nuevas, no entran en este plan hasta que arme otro.
          </p>
        </div>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">
          Aún no se compromete a un plan. Cuando lo haga desde su link, aparecerá aquí.
        </p>
      )}
    </section>
  );
}

function DetailSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-52 rounded-3xl" />
      <Skeleton className="h-20 rounded-3xl" />
      <Skeleton className="h-56 rounded-3xl" />
    </div>
  );
}
