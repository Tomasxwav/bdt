import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DebtorForm } from "@/components/admin/debtor-form";
import { Skeleton } from "@/components/ui/skeleton";
import { getDebtorForEdit } from "@/server/queries/admin";

export const metadata: Metadata = { title: "Editar deudor" };

export default function EditDebtorPage({ params }: PageProps<"/admin/deudores/[id]/editar">) {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight">Editar deudor</h1>
      <Suspense fallback={<Skeleton className="h-96 rounded-3xl" />}>
        <EditForm params={params} />
      </Suspense>
    </div>
  );
}

async function EditForm({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const debtor = await getDebtorForEdit(id);
  if (!debtor) notFound();
  return <DebtorForm debtor={debtor} />;
}
