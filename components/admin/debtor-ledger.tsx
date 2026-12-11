"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownLeft,
  CalendarClock,
  HandCoins,
  HeartHandshake,
  MoreVertical,
  Pencil,
  Plus,
  Trash2,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import { DebtStatusBadge } from "@/components/brand/debt-status-badge";
import { Money } from "@/components/brand/money";
import { ProgressBar } from "@/components/brand/progress-bar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { formatDateOnly } from "@/lib/finance/dates";
import { formatMXN } from "@/lib/finance/money";
import { paymentMethodLabels } from "@/lib/validation/schemas";
import { deleteDebt, setDebtForgiven } from "@/server/actions/debts";
import { deletePayment } from "@/server/actions/payments";
import type { DebtDetail, PaymentDetail } from "@/server/queries/admin";
import { ConfirmDialog } from "./confirm-dialog";
import { DebtDialog, type EditableDebt } from "./debt-dialog";
import { PaymentDialog, type EditablePayment } from "./payment-dialog";

type Confirm =
  | { kind: "delete-debt"; debt: DebtDetail }
  | { kind: "forgive"; debt: DebtDetail }
  | { kind: "delete-payment"; payment: PaymentDetail };

export function DebtorLedger({
  debtorId,
  debts,
  payments,
}: {
  debtorId: string;
  debts: DebtDetail[];
  payments: PaymentDetail[];
}) {
  const [debtDialog, setDebtDialog] = useState<{ open: boolean; debt?: EditableDebt }>({ open: false });
  const [payDialog, setPayDialog] = useState<{ open: boolean; debtId?: string; payment?: EditablePayment }>({
    open: false,
  });
  const [confirm, setConfirm] = useState<Confirm | null>(null);

  const allDebts = useMemo(
    () => debts.map((d) => ({ id: d.id, concept: d.concept, remainingCents: d.balance.remainingCents })),
    [debts],
  );
  const payable = useMemo(() => allDebts.filter((d) => d.remainingCents > 0), [allDebts]);

  const toEditable = (d: DebtDetail): EditableDebt => ({
    id: d.id,
    concept: d.concept,
    amountCents: d.balance.amountCents,
    lentAt: d.lentAt,
    dueDate: d.dueDate,
    notes: d.notes,
  });

  return (
    <>
      {/* ─── Deudas ─────────────────────────────────────────────── */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Deudas</h2>
          <Button variant="secondary" className="h-10 rounded-full px-4" onClick={() => setDebtDialog({ open: true })}>
            <Plus aria-hidden />
            Nueva deuda
          </Button>
        </div>

        {debts.length === 0 ? (
          <div className="rounded-3xl bg-card p-6 text-center text-sm text-muted-foreground">
            Sin deudas registradas. Agrega la primera con “Nueva deuda”.
          </div>
        ) : (
          debts.map((debt) => (
            <article key={debt.id} className="rounded-3xl bg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate font-semibold">{debt.concept}</h3>
                    <DebtStatusBadge status={debt.balance.status} />
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Prestado el {formatDateOnly(debt.lentAt)}
                    {debt.dueDate && (
                      <>
                        {" · "}
                        <CalendarClock className="inline size-3.5 align-[-2px]" aria-hidden /> límite{" "}
                        {formatDateOnly(debt.dueDate)}
                      </>
                    )}
                  </p>
                </div>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={<Button variant="ghost" size="icon" className="-mt-1 -mr-2 rounded-full" aria-label={`Opciones de ${debt.concept}`} />}
                  >
                    <MoreVertical aria-hidden />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    {debt.balance.remainingCents > 0 && (
                      <DropdownMenuItem className="py-2" onClick={() => setPayDialog({ open: true, debtId: debt.id })}>
                        <HandCoins aria-hidden />
                        Registrar abono
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem className="py-2" onClick={() => setDebtDialog({ open: true, debt: toEditable(debt) })}>
                      <Pencil aria-hidden />
                      Editar
                    </DropdownMenuItem>
                    {debt.forgiven ? (
                      <DropdownMenuItem
                        className="py-2"
                        onClick={async () => {
                          const r = await setDebtForgiven(debt.id, false);
                          if (r.ok) toast.success("Se deshizo el perdón");
                          else toast.error(r.error);
                        }}
                      >
                        <Undo2 aria-hidden />
                        Deshacer perdón
                      </DropdownMenuItem>
                    ) : (
                      debt.balance.remainingCents > 0 && (
                        <DropdownMenuItem className="py-2" onClick={() => setConfirm({ kind: "forgive", debt })}>
                          <HeartHandshake aria-hidden />
                          Perdonar lo que falta
                        </DropdownMenuItem>
                      )
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="py-2" variant="destructive" onClick={() => setConfirm({ kind: "delete-debt", debt })}>
                      <Trash2 aria-hidden />
                      Eliminar
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              <div className="mt-4 flex items-end justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Falta</p>
                  <Money cents={debt.balance.remainingCents} className="text-2xl font-bold" />
                </div>
                <p className="text-right text-xs text-muted-foreground">
                  de <Money cents={debt.balance.amountCents} className="font-semibold text-foreground" />
                  <br />
                  {debt.balance.progressPct}% pagado
                </p>
              </div>
              <ProgressBar value={debt.balance.progressPct} className="mt-3" label={`Avance de ${debt.concept}`} />
              {debt.balance.forgivenCents > 0 && (
                <p className="mt-2 text-xs text-muted-foreground">
                  Perdonaste <Money cents={debt.balance.forgivenCents} />. Qué corazón.
                </p>
              )}
              {debt.notes && <p className="mt-3 rounded-2xl bg-background p-3 text-xs text-muted-foreground">{debt.notes}</p>}
              {debt.balance.remainingCents > 0 && (
                <Button
                  className="mt-4 h-11 w-full rounded-full"
                  onClick={() => setPayDialog({ open: true, debtId: debt.id })}
                >
                  <HandCoins aria-hidden />
                  Registrar abono
                </Button>
              )}
            </article>
          ))
        )}
      </section>

      {/* ─── Movimientos ────────────────────────────────────────── */}
      <section className="rounded-3xl bg-card p-5">
        <h2 className="text-lg font-bold">Movimientos</h2>
        {payments.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Todavía no hay abonos.</p>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {payments.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                  <ArrowDownLeft className="size-4" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    Abono · {paymentMethodLabels[p.method].toLowerCase()}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {formatDateOnly(p.paidAt)} · {p.concept}
                    {p.note && ` · ${p.note}`}
                  </p>
                </div>
                <Money cents={p.amountCents} className="text-sm font-bold text-primary" />
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={<Button variant="ghost" size="icon-sm" className="rounded-full" aria-label="Opciones del abono" />}
                  >
                    <MoreVertical aria-hidden />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-40">
                    <DropdownMenuItem className="py-2" onClick={() => setPayDialog({ open: true, payment: p })}>
                      <Pencil aria-hidden />
                      Editar
                    </DropdownMenuItem>
                    <DropdownMenuItem className="py-2" variant="destructive" onClick={() => setConfirm({ kind: "delete-payment", payment: p })}>
                      <Trash2 aria-hidden />
                      Eliminar
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ─── Diálogos ───────────────────────────────────────────── */}
      <DebtDialog
        debtorId={debtorId}
        debt={debtDialog.debt}
        open={debtDialog.open}
        onOpenChange={(open) => setDebtDialog((s) => ({ ...s, open }))}
      />
      <PaymentDialog
        debts={payDialog.payment ? allDebts : payable}
        debtId={payDialog.debtId}
        payment={payDialog.payment}
        open={payDialog.open}
        onOpenChange={(open) => setPayDialog((s) => ({ ...s, open }))}
      />
      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        {...confirmCopy(confirm)}
        onConfirm={async () => {
          if (!confirm) return true;
          const r =
            confirm.kind === "delete-debt"
              ? await deleteDebt(confirm.debt.id)
              : confirm.kind === "forgive"
                ? await setDebtForgiven(confirm.debt.id, true)
                : await deletePayment(confirm.payment.id);
          if (!r.ok) {
            toast.error(r.error);
            return false;
          }
          toast.success(
            confirm.kind === "delete-debt"
              ? "Deuda eliminada"
              : confirm.kind === "forgive"
                ? "Deuda perdonada"
                : "Abono eliminado",
          );
          return true;
        }}
      />
    </>
  );
}

function confirmCopy(c: Confirm | null) {
  if (!c) return { title: "", description: "", confirmLabel: "" };
  switch (c.kind) {
    case "delete-debt":
      return {
        title: `¿Eliminar “${c.debt.concept}”?`,
        description: `Se borra la deuda de ${formatMXN(c.debt.balance.amountCents)} y sus ${c.debt.balance.paidCents > 0 ? "abonos" : "datos"}. No se puede deshacer.`,
        confirmLabel: "Eliminar",
        destructive: true,
      };
    case "forgive":
      return {
        title: "¿Perdonar lo que falta?",
        description: `Se dejan de cobrar ${formatMXN(c.debt.balance.remainingCents)} de “${c.debt.concept}”. Puedes deshacerlo después.`,
        confirmLabel: "Perdonar",
      };
    case "delete-payment":
      return {
        title: "¿Eliminar este abono?",
        description: `El abono de ${formatMXN(c.payment.amountCents)} del ${formatDateOnly(c.payment.paidAt)} se borra y el saldo vuelve a subir.`,
        confirmLabel: "Eliminar",
        destructive: true,
      };
  }
}
