"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, Copy, KeyRound, Loader2, MessageCircle, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { regenerateAccessToken, removeDebtorPin, setDebtorPin } from "@/server/actions/debtors";
import { ConfirmDialog } from "./confirm-dialog";
import { FormField } from "./form-field";

type Props = {
  debtorId: string;
  displayName: string;
  phone: string | null;
  accessToken: string;
  hasPin: boolean;
};

const noopSubscribe = () => () => {};

/** Número para wa.me: solo dígitos; a 10 dígitos se le antepone 52 (México). */
function waNumber(phone: string | null): string {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  return digits.length === 10 ? `52${digits}` : digits;
}

export function ShareCard({ debtorId, displayName, phone, accessToken, hasPin }: Props) {
  // El origen real (localhost, preview o producción) solo se conoce en el navegador.
  const origin = useSyncExternalStore(
    noopSubscribe,
    () => window.location.origin,
    () => "",
  );
  const [copied, setCopied] = useState(false);
  const [confirmRegen, setConfirmRegen] = useState(false);
  const [pinOpen, setPinOpen] = useState(false);
  const [confirmRemovePin, setConfirmRemovePin] = useState(false);

  const link = `${origin}/d/${accessToken}`;
  const message =
    `¡Hola, ${displayName}! Este es tu estado de cuenta en BDT, el Banco de Tomás. ` +
    `Ahí ves cuánto debes, tus abonos y puedes armar tu plan de pago:\n${link}` +
    "\n\nTip: ábrelo y agrégalo a tu pantalla de inicio para tenerlo como app." +
    (hasPin ? "\n\nTu PIN te lo paso por separado." : "");
  const waHref = `https://wa.me/${waNumber(phone)}?text=${encodeURIComponent(message)}`;

  async function copy() {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    toast.success("Link copiado");
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <section className="rounded-3xl bg-card p-5">
      <h2 className="font-bold">Link del deudor</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Con este link {displayName} ve su saldo. No lo compartas en grupos.
      </p>

      <div className="mt-4 flex gap-2">
        <Input readOnly value={origin ? link : "…"} aria-label="Link del deudor" className="font-mono text-xs" onFocus={(e) => e.currentTarget.select()} />
        <Button variant="outline" size="icon-lg" className="size-11 shrink-0 rounded-xl" onClick={copy} aria-label="Copiar link">
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
        </Button>
      </div>

      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#25D366] font-semibold text-[#0b3d1f] transition-opacity hover:opacity-90"
      >
        <MessageCircle className="size-5" aria-hidden />
        Compartir por WhatsApp
      </a>

      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button variant="secondary" className="h-11 rounded-full" onClick={() => setConfirmRegen(true)}>
          <RefreshCw aria-hidden />
          Nuevo link
        </Button>
        <Button variant="secondary" className="h-11 rounded-full" onClick={() => setPinOpen(true)}>
          <KeyRound aria-hidden />
          {hasPin ? "Cambiar PIN" : "Poner PIN"}
        </Button>
      </div>
      {hasPin && (
        <button
          type="button"
          onClick={() => setConfirmRemovePin(true)}
          className="mt-3 w-full text-center text-xs text-muted-foreground underline-offset-4 hover:underline"
        >
          Quitar PIN
        </button>
      )}

      <ConfirmDialog
        open={confirmRegen}
        onOpenChange={setConfirmRegen}
        title="¿Generar un link nuevo?"
        description="El link actual dejará de funcionar de inmediato. Úsalo si se compartió con quien no debía."
        confirmLabel="Generar link nuevo"
        onConfirm={async () => {
          const r = await regenerateAccessToken(debtorId);
          if (!r.ok) {
            toast.error(r.error);
            return false;
          }
          toast.success("Link nuevo listo. Mándaselo otra vez.");
          return true;
        }}
      />

      <ConfirmDialog
        open={confirmRemovePin}
        onOpenChange={setConfirmRemovePin}
        title="¿Quitar el PIN?"
        description="Cualquiera con el link podrá ver el saldo sin escribir PIN."
        confirmLabel="Quitar PIN"
        destructive
        onConfirm={async () => {
          const r = await removeDebtorPin(debtorId);
          if (!r.ok) {
            toast.error(r.error);
            return false;
          }
          toast.success("PIN eliminado");
          return true;
        }}
      />

      <PinDialog debtorId={debtorId} open={pinOpen} onOpenChange={setPinOpen} />
    </section>
  );
}

function PinDialog({
  debtorId,
  open,
  onOpenChange,
}: {
  debtorId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-3xl p-6">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold">PIN de 4 dígitos</DialogTitle>
          <DialogDescription>Se le pedirá al abrir su link. Solo se guarda cifrado.</DialogDescription>
        </DialogHeader>
        {/* El contenido se desmonta al cerrar, así que el formulario empieza limpio cada vez. */}
        <PinForm debtorId={debtorId} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function PinForm({ debtorId, onDone }: { debtorId: string; onDone: () => void }) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{4}$/.test(pin)) return setError("El PIN son 4 dígitos");
    setPending(true);
    const r = await setDebtorPin(debtorId, { pin });
    setPending(false);
    if (!r.ok) return setError(r.fieldErrors?.pin ?? r.error);
    toast.success("PIN guardado. Pásaselo por un medio distinto al link.");
    onDone();
  }

  return (
        <form onSubmit={save} className="space-y-4" noValidate>
          <FormField id="pin" label="PIN" error={error}>
            <Input
              id="pin"
              value={pin}
              onChange={(e) => {
                setPin(e.target.value.replace(/\D/g, "").slice(0, 4));
                setError(undefined);
              }}
              inputMode="numeric"
              autoComplete="off"
              maxLength={4}
              placeholder="••••"
              aria-invalid={error ? true : undefined}
              className="money text-center text-2xl tracking-[0.5em]"
            />
          </FormField>
          <Button type="submit" size="lg" className="h-12 w-full rounded-full text-base" disabled={pending}>
            {pending && <Loader2 className="animate-spin" aria-hidden />}
            Guardar PIN
          </Button>
        </form>
  );
}
