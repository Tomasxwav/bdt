"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { applyServerErrors } from "@/lib/forms";
import { debtorSchema, type DebtorData, type DebtorFormInput } from "@/lib/validation/schemas";
import { createDebtor, updateDebtor } from "@/server/actions/debtors";
import { FormField, fieldA11y } from "./form-field";

type Props = {
  debtor?: { id: string; name: string; nickname: string | null; phone: string | null; notes: string | null };
};

export function DebtorForm({ debtor }: Props) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    getValues,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DebtorFormInput, unknown, DebtorData>({
    resolver: zodResolver(debtorSchema),
    defaultValues: {
      name: debtor?.name ?? "",
      nickname: debtor?.nickname ?? "",
      phone: debtor?.phone ?? "",
      notes: debtor?.notes ?? "",
    },
  });

  async function onSubmit() {
    // Mandamos lo capturado (input crudo); el servidor vuelve a validar.
    const input = getValues();

    if (debtor) {
      const result = await updateDebtor(debtor.id, input);
      if (!result.ok) return applyServerErrors(result, setError);
      toast.success("Datos actualizados");
      router.push(`/admin/deudores/${debtor.id}`);
    } else {
      const result = await createDebtor(input);
      if (!result.ok) return applyServerErrors(result, setError);
      toast.success("Deudor registrado. Ahora agrégale su primera deuda.");
      router.push(`/admin/deudores/${result.data.id}`);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 rounded-3xl bg-card p-5" noValidate>
      <FormField id="name" label="Nombre" error={errors.name?.message}>
        <Input {...register("name")} {...fieldA11y("name", errors.name?.message)} autoComplete="off" placeholder="Juan López" />
      </FormField>
      <FormField
        id="nickname"
        label="Apodo"
        optional
        hint="Así lo saludará la app"
        error={errors.nickname?.message}
      >
        <Input {...register("nickname")} {...fieldA11y("nickname", errors.nickname?.message)} autoComplete="off" placeholder="Juanito" />
      </FormField>
      <FormField
        id="phone"
        label="WhatsApp"
        optional
        hint="10 dígitos; sirve para compartirle su link"
        error={errors.phone?.message}
      >
        <Input
          {...register("phone")}
          {...fieldA11y("phone", errors.phone?.message)}
          type="tel"
          inputMode="tel"
          autoComplete="off"
          placeholder="55 1234 5678"
        />
      </FormField>
      <FormField id="notes" label="Notas" optional error={errors.notes?.message}>
        <Textarea {...register("notes")} {...fieldA11y("notes", errors.notes?.message)} placeholder="Solo tú las ves" />
      </FormField>
      <div className="flex gap-3 pt-1">
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="h-12 flex-1 rounded-full"
          onClick={() => router.back()}
        >
          Cancelar
        </Button>
        <Button type="submit" size="lg" className="h-12 flex-1 rounded-full text-base" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
          {debtor ? "Guardar" : "Registrar"}
        </Button>
      </div>
    </form>
  );
}
