"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LockKeyhole } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { verifyDebtorPin } from "@/server/actions/debtor-pin";

export function PinGate({ token, displayName }: { token: string; displayName: string }) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function submit(value: string) {
    if (!/^\d{4}$/.test(value)) {
      setError("El PIN son 4 dígitos.");
      return;
    }
    startTransition(async () => {
      const r = await verifyDebtorPin(token, { pin: value });
      if (r.ok) {
        router.refresh();
      } else {
        setError(r.error);
        setPin("");
        inputRef.current?.focus();
      }
    });
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 py-10">
      <Logo size={44} withWordmark />
      <div className="mt-16 flex flex-1 flex-col">
        <span className="flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground">
          <LockKeyhole className="size-6" aria-hidden />
        </span>
        <h1 className="mt-6 text-2xl font-bold tracking-tight">
          Hola, <span className="text-primary">{displayName}</span>
        </h1>
        <p className="mt-2 text-muted-foreground">
          Escribe tu PIN de 4 dígitos para ver tu estado de cuenta. Te lo pasó Tomás.
        </p>

        <form
          className="mt-8"
          onSubmit={(e) => {
            e.preventDefault();
            submit(pin);
          }}
        >
          <label htmlFor="pin" className="sr-only">
            PIN de 4 dígitos
          </label>
          <div className="relative" onClick={() => inputRef.current?.focus()}>
            {/* Cuatro casillas visuales sobre un único input real (mejor para autocompletar y lectores de pantalla) */}
            <input
              ref={inputRef}
              id="pin"
              value={pin}
              onChange={(e) => {
                const v = e.target.value.replace(/\D/g, "").slice(0, 4);
                setPin(v);
                setError(undefined);
                if (v.length === 4) submit(v);
              }}
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus
              maxLength={4}
              readOnly={pending}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "pin-error" : undefined}
              className="absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
            />
            <div className="grid grid-cols-4 gap-3" aria-hidden>
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className={cn(
                    "flex h-16 items-center justify-center rounded-2xl border-2 bg-card text-3xl font-bold transition-colors",
                    i === pin.length && !pending ? "border-primary" : "border-transparent",
                    error && "border-destructive/60",
                  )}
                >
                  {pin[i] ? "•" : ""}
                </div>
              ))}
            </div>
          </div>
          {error && (
            <p id="pin-error" role="alert" className="mt-4 text-sm font-medium text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" size="lg" className="mt-8 h-12 w-full rounded-full text-base" disabled={pending}>
            {pending && <Loader2 className="animate-spin" aria-hidden />}
            {pending ? "Abriendo la bóveda…" : "Entrar"}
          </Button>
        </form>
      </div>
    </main>
  );
}
