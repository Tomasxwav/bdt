"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { EllipsisVertical, Share, Smartphone, X } from "lucide-react";
import { Button } from "@/components/ui/button";

// Invita a agregar BDT a la pantalla de inicio. No aparece si ya está
// instalada (modo standalone) o si el deudor dijo "ahora no".

const DISMISS_KEY = "bdt:install-dismissed";
const DISMISS_EVENT = "bdt:install-dismissed-change";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

type Platform = "ios" | "android" | "other";

function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  const iPadOS = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  if (/iphone|ipad|ipod/i.test(ua) || iPadOS) return "ios";
  if (/android/i.test(ua)) return "android";
  return "other";
}

function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function subscribe(onChange: () => void) {
  window.addEventListener(DISMISS_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(DISMISS_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

/** null en el servidor; en el cliente, la plataforma si hay que mostrar el aviso. */
function useHintPlatform(): Platform | null {
  return useSyncExternalStore(
    subscribe,
    () => (isStandalone() || localStorage.getItem(DISMISS_KEY) === "1" ? null : detectPlatform()),
    () => null,
  );
}

export function InstallHint() {
  const platform = useHintPlatform();
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault(); // guardamos el evento para lanzarlo con nuestro botón
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => dismiss();
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  // En escritorio solo tiene sentido si el navegador ofrece instalar.
  if (!platform || (platform === "other" && !deferred)) return null;

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    const { outcome } = await deferred.userChoice;
    setDeferred(null);
    if (outcome === "accepted") dismiss();
  }

  return (
    <aside className="relative mx-5 mt-2 rounded-3xl bg-mint p-5 text-accent-foreground" aria-label="Instalar BDT">
      <button
        type="button"
        onClick={dismiss}
        className="absolute top-3 right-3 flex size-9 items-center justify-center rounded-full hover:bg-black/5"
        aria-label="Ahora no"
      >
        <X className="size-4" aria-hidden />
      </button>
      <div className="flex items-start gap-3 pr-6">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Smartphone className="size-5" aria-hidden />
        </span>
        <div>
          <p className="font-bold">Tenme a la mano</p>
          <p className="mt-0.5 text-sm">Agrega BDT a tu pantalla de inicio y ábrelo como una app.</p>
        </div>
      </div>

      {deferred ? (
        <Button className="mt-4 w-full rounded-full" onClick={install}>
          Instalar BDT
        </Button>
      ) : platform === "ios" ? (
        <ol className="mt-4 space-y-1.5 text-sm">
          <li className="flex items-center gap-2">
            <Step n={1} /> Toca <Share className="inline size-4" aria-label="Compartir" /> <strong>Compartir</strong> en Safari
          </li>
          <li className="flex items-center gap-2">
            <Step n={2} /> Elige <strong>Agregar a inicio</strong>
          </li>
        </ol>
      ) : (
        <ol className="mt-4 space-y-1.5 text-sm">
          <li className="flex items-center gap-2">
            <Step n={1} /> Toca <EllipsisVertical className="inline size-4" aria-label="menú" /> en Chrome
          </li>
          <li className="flex items-center gap-2">
            <Step n={2} /> Elige <strong>Agregar a la pantalla principal</strong>
          </li>
        </ol>
      )}
    </aside>
  );
}

function dismiss() {
  localStorage.setItem(DISMISS_KEY, "1");
  window.dispatchEvent(new Event(DISMISS_EVENT));
}

function Step({ n }: { n: number }) {
  return (
    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
      {n}
    </span>
  );
}
