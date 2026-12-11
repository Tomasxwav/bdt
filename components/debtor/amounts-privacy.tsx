"use client";

import { createContext, use, useCallback, useSyncExternalStore } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";

// "Ocultar saldo", como en las apps bancarias: difumina todos los montos
// (.money) dentro del contenedor. Se recuerda en este dispositivo.

const KEY = "bdt:hide-amounts";
const EVENT = "bdt:hide-amounts-change";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

const PrivacyContext = createContext<{ hidden: boolean; toggle: () => void } | null>(null);

export function AmountsPrivacy({ children }: { children: React.ReactNode }) {
  const hidden = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(KEY) === "1",
    () => false,
  );
  const toggle = useCallback(() => {
    localStorage.setItem(KEY, hidden ? "0" : "1");
    window.dispatchEvent(new Event(EVENT));
  }, [hidden]);

  return (
    <PrivacyContext value={{ hidden, toggle }}>
      <div
        data-hide-amounts={hidden || undefined}
        className="[&[data-hide-amounts]_.money]:blur-[7px] [&[data-hide-amounts]_.money]:select-none [&_.money]:transition-[filter]"
      >
        {children}
      </div>
    </PrivacyContext>
  );
}

export function HideAmountsButton() {
  const ctx = use(PrivacyContext);
  if (!ctx) return null;
  return (
    <Button
      variant="ghost"
      size="icon-lg"
      className="size-11 rounded-full"
      onClick={ctx.toggle}
      aria-pressed={ctx.hidden}
      aria-label={ctx.hidden ? "Mostrar montos" : "Ocultar montos"}
    >
      {ctx.hidden ? <EyeOff className="size-6" aria-hidden /> : <Eye className="size-6" aria-hidden />}
    </Button>
  );
}
