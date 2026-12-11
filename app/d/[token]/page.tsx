import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DebtorHome } from "@/components/debtor/debtor-home";
import { PinGate } from "@/components/debtor/pin-gate";
import { Skeleton } from "@/components/ui/skeleton";
import { getDebtorView } from "@/server/queries/debtor";

export const metadata: Metadata = {
  title: "Tu estado de cuenta",
  // El token va en la URL: que no se filtre en el header Referer.
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default function DebtorPage({ params }: PageProps<"/d/[token]">) {
  return (
    <Suspense fallback={<DebtorSkeleton />}>
      <DebtorScreen params={params} />
    </Suspense>
  );
}

async function DebtorScreen({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const result = await getDebtorView(token);

  if (result.status === "not-found") notFound();
  if (result.status === "locked") return <PinGate token={token} displayName={result.displayName} />;
  return <DebtorHome view={result.view} />;
}

function DebtorSkeleton() {
  return (
    <div className="mx-auto w-full max-w-md space-y-5 px-5 pt-8">
      <div className="flex items-center gap-3">
        <Skeleton className="size-14 rounded-full" />
        <Skeleton className="h-7 w-40" />
      </div>
      <div className="flex gap-3">
        <Skeleton className="h-36 w-[78%] rounded-3xl" />
        <Skeleton className="h-36 flex-1 rounded-3xl" />
      </div>
      <Skeleton className="h-64 rounded-3xl" />
    </div>
  );
}
