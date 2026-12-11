"use client";

import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { todayDateOnly, type DateOnly } from "@/lib/finance/dates";
import { centsToDecimal, formatMXN } from "@/lib/finance/money";
import { applyServerErrors } from "@/lib/forms";
import {
  paymentMethodLabels,
  paymentMethods,
  paymentSchema,
  type PaymentFormInput,
} from "@/lib/validation/schemas";
import { createPayment, updatePayment } from "@/server/actions/payments";
import { FormField, fieldA11y, nativeSelectClass } from "./form-field";

export type PayableDebt = { id: string; concept: string; remainingCents: number };

export type EditablePayment = {
  id: string;
  debtId: string;
  concept: string;
  amountCents: number;
  paidAt: DateOnly;
  method: PaymentFormInput["method"];
  note: string | null;
};

const formSchema = paymentSchema.extend({ debtId: z.string().min(1, "Elige una deuda") });
type FormValues = z.input<typeof formSchema>;
type FormOutput = z.output<typeof formSchema>;

function defaults(debts: PayableDebt[], debtId?: string, payment?: EditablePayment): FormValues {
  return {
    debtId: payment?.debtId ?? debtId ?? debts[0]?.id ?? "",
    amount: payment ? centsToDecimal(payment.amountCents).toFixed(2) : "",
    paidAt: payment?.paidAt ?? todayDateOnly(),
    method: payment?.method ?? "TRANSFER",
    note: payment?.note ?? "",
  };
}

/**
 * Registrar un abono nuevo (eligiendo la deuda) o editar uno existente.
 * El servidor valida que no se pase de lo que falta por pagar.
 */
export function PaymentDialog({
  debts,
  debtId,
  payment,
  open,
  onOpenChange,
}: {
  debts: PayableDebt[];
  debtId?: string;
  payment?: EditablePayment;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const {
    register,
    handleSubmit,
    getValues,
    setError,
    reset,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormValues, unknown, FormOutput>({
    resolver: zodResolver(formSchema),
    defaultValues: defaults(debts, debtId, payment),
  });

  useEffect(() => {
    if (open) reset(defaults(debts, debtId, payment));
  }, [open, debts, debtId, payment, reset]);

  const selectedId = useWatch({ control, name: "debtId" });
  const selected = debts.find((d) => d.id === selectedId);
  // Al editar, lo que se puede abonar incluye el monto actual del abono.
  const maxCents = selected ? selected.remainingCents + (payment?.amountCents ?? 0) : 0;

  async function onSubmit() {
    const { debtId: targetDebtId, ...input } = getValues();
    const result = payment
      ? await updatePayment(payment.id, input)
      : await createPayment(targetDebtId, input);
    if (!result.ok) return applyServerErrors(result, setError);
    toast.success(payment ? "Abono actualizado" : "Abono registrado. ¡Bien ahí!");
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl p-6 sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">{payment ? "Editar abono" : "Registrar abono"}</DialogTitle>
          {selected && (
            <DialogDescription>
              {payment ? payment.concept : selected.concept}: falta {formatMXN(maxCents)}
            </DialogDescription>
          )}
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {!payment && debts.length > 1 && (
            <FormField id="debtId" label="Deuda">
              <select {...register("debtId")} id="debtId" className={nativeSelectClass}>
                {debts.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.concept} · falta {formatMXN(d.remainingCents)}
                  </option>
                ))}
              </select>
            </FormField>
          )}
          <FormField id="pay-amount" label="Monto" error={errors.amount?.message}>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground">
                $
              </span>
              <Input
                {...register("amount")}
                {...fieldA11y("pay-amount", errors.amount?.message)}
                inputMode="decimal"
                placeholder="500.00"
                className="money pl-7 pr-24"
                autoComplete="off"
              />
              {maxCents > 0 && (
                <button
                  type="button"
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground"
                  onClick={() =>
                    setValue("amount", centsToDecimal(maxCents).toFixed(2), { shouldValidate: true })
                  }
                >
                  Liquidar
                </button>
              )}
            </div>
          </FormField>
          <div className="grid grid-cols-2 gap-3">
            <FormField id="paidAt" label="Fecha" error={errors.paidAt?.message}>
              <Input
                type="date"
                max={todayDateOnly()}
                {...register("paidAt")}
                {...fieldA11y("paidAt", errors.paidAt?.message)}
              />
            </FormField>
            <FormField id="method" label="Método" error={errors.method?.message}>
              <select {...register("method")} {...fieldA11y("method", errors.method?.message)} className={nativeSelectClass}>
                {paymentMethods.map((m) => (
                  <option key={m} value={m}>
                    {paymentMethodLabels[m]}
                  </option>
                ))}
              </select>
            </FormField>
          </div>
          <FormField id="note" label="Nota" optional hint="Solo tú la ves" error={errors.note?.message}>
            <Input {...register("note")} {...fieldA11y("note", errors.note?.message)} placeholder="Me pagó en la fiesta" autoComplete="off" />
          </FormField>
          <Button type="submit" size="lg" className="h-12 w-full rounded-full text-base" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
            {payment ? "Guardar cambios" : "Registrar abono"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
