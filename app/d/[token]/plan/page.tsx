import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PartyPopper } from "lucide-react";
import { PinGate } from "@/components/debtor/pin-gate";
import { Planner } from "@/components/debtor/planner";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getDebtorView } from "@/server/queries/debtor";

export const metadata: Metadata = {
  title: "Planea tus pagos",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default function PlanPage({ params }: PageProps<"/d/[token]/plan">) {
  return (
    <Suspense fallback={<PlanSkeleton />}>
      <PlanScreen params={params} />
    </Suspense>
  );
}

async function PlanScreen({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const result = await getDebtorView(token);

  if (result.status === "not-found") notFound();
  if (result.status === "locked") return <PinGate token={token} displayName={result.displayName} />;

  const { view } = result;
  if (view.summary.remainingCents === 0) {
    return (
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-start px-6 py-16">
        <span className="flex size-14 items-center justify-center rounded-full bg-gold text-gold-foreground">
          <PartyPopper className="size-6" aria-hidden />
        </span>
        <h1 className="mt-6 text-2xl font-bold tracking-tight">No hay nada que planear</h1>
        <p className="mt-2 text-muted-foreground">Estás al cero con Tomás. Disfrútalo.</p>
        <Button className="mt-8 rounded-full" nativeButton={false} render={<Link href={`/d/${view.token}`} />}>
          Volver a mi cuenta
        </Button>
      </main>
    );
  }

  return (
    <Planner
      token={view.token}
      today={view.today}
      balanceCents={view.summary.remainingCents}
      existingPlan={
        view.activePlan
          ? {
              frequency: view.activePlan.frequency,
              amountPerPeriodCents: view.activePlan.amountPerPeriodCents,
              endDate: view.activePlan.endDate,
            }
          : null
      }
    />
  );
}

function PlanSkeleton() {
  return (
    <div className="mx-auto w-full max-w-md space-y-5 px-5 pt-8">
      <Skeleton className="h-7 w-48" />
      <Skeleton className="h-12 w-40" />
      <Skeleton className="h-56 rounded-3xl" />
      <Skeleton className="h-40 rounded-3xl" />
    </div>
  );
}
