"use client";

import { useEffect } from "react";

/** Registra /sw.js en producción (en desarrollo estorbaría al recargado en caliente). */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
      // Sin service worker la app funciona igual; solo no habrá página offline.
    });
  }, []);
  return null;
}
