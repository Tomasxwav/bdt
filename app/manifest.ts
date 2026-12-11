import type { MetadataRoute } from "next";
import { PWA_COLORS, PWA_ICONS } from "@/lib/pwa";

/** Manifiesto general: instalar BDT desde el panel abre directo el admin. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/admin",
    name: "BDT · Banco de Tomás",
    short_name: "BDT",
    description: "El panel de Tomás para llevar quién le debe y cuánto.",
    lang: "es-MX",
    start_url: "/admin",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: PWA_COLORS.background,
    theme_color: PWA_COLORS.theme,
    icons: PWA_ICONS,
  };
}
