"use client";

import { WifiOff } from "lucide-react";
import { useOffline } from "next/offline";

/** Aviso global cuando se cae la conexión; Next reintenta solo al volver. */
export function OfflineBanner() {
  const offline = useOffline();
  if (!offline) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-0 top-0 z-50 flex items-center justify-center gap-2 bg-ink px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 text-sm font-medium text-white"
    >
      <WifiOff className="size-4" aria-hidden />
      Sin conexión. En cuanto vuelva el internet, seguimos donde te quedaste.
    </div>
  );
}
