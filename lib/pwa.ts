import type { MetadataRoute } from "next";

/** Datos comunes de los manifiestos (admin y por deudor). */
export const PWA_COLORS = { theme: "#0b6e4f", background: "#f2f2ee" } as const;

export const PWA_ICONS: MetadataRoute.Manifest["icons"] = [
  { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
  { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
  { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
];
