import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { AlertTriangle, ArrowDownLeft, ChevronRight, UserPlus, Users } from "lucide-react";
import { Money } from "@/components/brand/money";
import { ProgressBar } from "@/components/brand/progress-bar";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDateOnly } from "@/lib/finance/dates";
import { percentOf } from "@/lib/finance/money";
import { paymentMethodLabels } from "@/lib/validation/schemas";
import { getDashboard } from "@/server/queries/admin";

export const metadata: Metadata = { title: "Panel" };

export default function AdminHomePage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const d = await getDashboard();
  const lentTotal = d.owedCents + d.collectedCents;

  return (
    <div className="space-y-4">
      <section className="rounded-3xl bg-primary p-6 text-primary-foreground">
        <p className="text-sm opacity-80">Te deben</p>
        <Money cents={d.owedCents} splitCents className="mt-1 block text-4xl font-bold" />
        <div className="mt-5">
          <ProgressBar
            tone="inverse"
            value={percentOf(d.collectedCents, lentTotal)}
            label="Porcentaje cobrado"
          />
          <p className="mt-2 text-xs opacity-80">
            Llevas cobrado <Money cents={d.collectedCents} className="font-semibold" />
          </p>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <Stat label="Deudores" value={d.debtorsCount} hint={`${d.debtorsWithBalance} con saldo`} />
        <Stat
          label="Vencidas"
          value={d.overdueDebts}
          hint={d.overdueDebts ? "Toca mandar recordatorio" : "Todo en orden"}
          alert={d.overdueDebts > 0}
        />
      </section>

      <section className="flex gap-3">
        <QuickAction href="/admin/deudores/nuevo" icon={<UserPlus className="size-5" />} label="Nuevo deudor" />
        <QuickAction href="/admin/deudores" icon={<Users className="size-5" />} label="Ver deudores" />
      </section>

      <section className="rounded-3xl bg-card p-5">
        <h2 className="font-bold">Abonos recientes</h2>
        {d.recentPayments.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Aún no hay abonos. La paciencia también es una inversión.
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {d.recentPayments.map((p) => (
              <li key={p.id}>
                <Link href={`/admin/deudores/${p.debtorId}`} className="flex items-center gap-3 py-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                    <ArrowDownLeft className="size-4" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">{p.debtorName}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {p.concept} · {paymentMethodLabels[p.method]} · {formatDateOnly(p.paidAt)}
                    </span>
                  </span>
                  <Money cents={p.amountCents} className="text-sm font-bold text-primary" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value, hint, alert }: { label: string; value: number; hint: string; alert?: boolean }) {
  return (
    <div className="rounded-3xl bg-card p-5">
      <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
        {alert && <AlertTriangle className="size-4 text-destructive" aria-hidden />}
        {label}
      </p>
      <p className="money mt-1 text-3xl font-bold">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

function QuickAction({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <Link
      href={href}
      className="flex flex-1 items-center gap-3 rounded-3xl bg-card p-4 text-sm font-semibold transition-colors hover:bg-accent"
    >
      <span className="flex size-10 items-center justify-center rounded-full bg-background">{icon}</span>
      <span className="flex-1">{label}</span>
      <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
    </Link>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-44 rounded-3xl" />
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-32 rounded-3xl" />
        <Skeleton className="h-32 rounded-3xl" />
      </div>
      <Skeleton className="h-64 rounded-3xl" />
    </div>
  );
}
