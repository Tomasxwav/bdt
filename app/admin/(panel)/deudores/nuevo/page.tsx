import type { Metadata } from "next";
import { DebtorForm } from "@/components/admin/debtor-form";

export const metadata: Metadata = { title: "Nuevo deudor" };

export default function NewDebtorPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Nuevo deudor</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Abrirle cuenta en BDT. Las deudas se agregan en el siguiente paso.
        </p>
      </div>
      <DebtorForm />
    </div>
  );
}
