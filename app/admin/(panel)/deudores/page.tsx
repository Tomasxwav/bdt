import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ChevronRight, UserPlus } from "lucide-react";
import { InitialsAvatar } from "@/components/brand/initials";
import { Money } from "@/components/brand/money";
import { ProgressBar } from "@/components/brand/progress-bar";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { listDebtors } from "@/server/queries/admin";

export const metadata: Metadata = { title: "Deudores" };

export default function DebtorsPage() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight">Deudores</h1>
        <Link
          href="/admin/deudores/nuevo"
          className={cn(buttonVariants({ size: "lg" }), "h-10 rounded-full px-4")}
        >
          <UserPlus aria-hidden />
          Nuevo
        </Link>
      </div>
      <Suspense fallback={<ListSkeleton />}>
        <DebtorList />
      </Suspense>
    </div>
  );
}

async function DebtorList() {
  const debtors = await listDebtors();

  if (debtors.length === 0) {
    return (
      <div className="rounded-3xl bg-card p-8 text-center">
        <p className="font-bold">Nadie te debe (todavía)</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Registra a tu primer deudor para empezar a llevar las cuentas.
        </p>
      </div>
    );
  }

  return (
    <ul className="overflow-hidden rounded-3xl bg-card">
      {debtors.map((d) => (
        <li key={d.id} className="border-b border-border last:border-0">
          <Link
            href={`/admin/deudores/${d.id}`}
            className="flex items-center gap-3 p-4 transition-colors hover:bg-accent/50"
          >
            <InitialsAvatar name={d.name} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="truncate font-semibold">
                  {d.nickname ?? d.name}
                  {d.nickname && (
                    <span className="ml-1.5 text-xs font-normal text-muted-foreground">{d.name}</span>
                  )}
                </p>
                <Money
                  cents={d.summary.remainingCents}
                  className={cn("shrink-0 text-sm font-bold", d.summary.remainingCents === 0 && "text-muted-foreground")}
                />
              </div>
              <ProgressBar value={d.summary.progressPct} className="mt-2 h-1.5" label="Avance de pago" />
              <p className="mt-1.5 text-xs text-muted-foreground">
                {d.summary.settled
                  ? "Liquidado"
                  : d.summary.openDebts === 0
                    ? "Sin deudas registradas"
                    : `${d.summary.progressPct}% pagado · ${d.summary.openDebts} ${d.summary.openDebts === 1 ? "deuda" : "deudas"}`}
                {d.summary.overdueDebts > 0 && (
                  <span className="ml-1 font-semibold text-destructive">· {d.summary.overdueDebts} vencida</span>
                )}
              </p>
            </div>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-px overflow-hidden rounded-3xl">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-20 rounded-none" />
      ))}
    </div>
  );
}
