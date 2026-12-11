"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { todayDateOnly, type DateOnly } from "@/lib/finance/dates";
import { centsToDecimal } from "@/lib/finance/money";
import { applyServerErrors } from "@/lib/forms";
import { debtSchema, type DebtData, type DebtFormInput } from "@/lib/validation/schemas";
import { createDebt, updateDebt } from "@/server/actions/debts";
import { FormField, fieldA11y } from "./form-field";

export type EditableDebt = {
  id: string;
  concept: string;
  amountCents: number;
  lentAt: DateOnly;
  dueDate: DateOnly | null;
  notes: string | null;
};

function defaults(debt?: EditableDebt): DebtFormInput {
  return {
    concept: debt?.concept ?? "",
    amount: debt ? centsToDecimal(debt.amountCents).toFixed(2) : "",
    lentAt: debt?.lentAt ?? todayDateOnly(),
    dueDate: debt?.dueDate ?? "",
    notes: debt?.notes ?? "",
  };
}

export function DebtDialog({
  debtorId,
  debt,
  open,
  onOpenChange,
}: {
  debtorId: string;
  debt?: EditableDebt;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const {
    register,
    handleSubmit,
    getValues,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<DebtFormInput, unknown, DebtData>({
    resolver: zodResolver(debtSchema),
    defaultValues: defaults(debt),
  });

  useEffect(() => {
    if (open) reset(defaults(debt));
  }, [open, debt, reset]);

  async function onSubmit() {
    const input = getValues();
    const result = debt ? await updateDebt(debt.id, input) : await createDebt(debtorId, input);
    if (!result.ok) return applyServerErrors(result, setError);
    toast.success(debt ? "Deuda actualizada" : "Deuda registrada");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">{debt ? "Editar deuda" : "Nueva deuda"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <FormField id="concept" label="Concepto" error={errors.concept?.message}>
            <Input
              {...register("concept")}
              {...fieldA11y("concept", errors.concept?.message)}
              placeholder="Boletos del concierto"
              autoComplete="off"
            />
          </FormField>
          <FormField id="amount" label="Monto" error={errors.amount?.message}>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground">
                $
              </span>
              <Input
                {...register("amount")}
                {...fieldA11y("amount", errors.amount?.message)}
                inputMode="decimal"
                placeholder="1,500.00"
                className="money pl-7"
                autoComplete="off"
              />
            </div>
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField id="lentAt" label="Fecha del préstamo" error={errors.lentAt?.message}>
              <Input type="date" {...register("lentAt")} {...fieldA11y("lentAt", errors.lentAt?.message)} />
            </FormField>
            <FormField id="dueDate" label="Fecha límite" optional error={errors.dueDate?.message}>
              <Input type="date" {...register("dueDate")} {...fieldA11y("dueDate", errors.dueDate?.message)} />
            </FormField>
          </div>
          <FormField id="debt-notes" label="Notas" optional hint="Solo tú las ves" error={errors.notes?.message}>
            <Textarea {...register("notes")} {...fieldA11y("debt-notes", errors.notes?.message)} />
          </FormField>
          <Button type="submit" size="lg" className="h-12 w-full rounded-full text-base" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
            {debt ? "Guardar cambios" : "Registrar deuda"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
