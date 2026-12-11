import { PWA_COLORS, PWA_ICONS } from "@/lib/pwa";
import { isPlausibleToken } from "@/server/queries/debtor";

/**
 * Manifiesto por deudor: al instalar desde su link, el ícono abre SU cuenta
 * (start_url y scope = /d/<token>). No consulta la base ni expone datos: solo
 * valida el formato del token.
 */
export async function GET(_req: Request, ctx: RouteContext<"/d/[token]/manifest.webmanifest">) {
  const { token } = await ctx.params;
  if (!isPlausibleToken(token)) return new Response("Not found", { status: 404 });

  const base = `/d/${token}`;
  const manifest = {
    id: base,
    name: "BDT · Mi cuenta con Tomás",
    short_name: "BDT",
    description: "Tu saldo, tus abonos y tu plan con el Banco de Tomás.",
    lang: "es-MX",
    start_url: base,
    scope: base,
    display: "standalone",
    orientation: "portrait",
    background_color: PWA_COLORS.background,
    theme_color: PWA_COLORS.theme,
    icons: PWA_ICONS,
  };

  return new Response(JSON.stringify(manifest), {
    headers: {
      "Content-Type": "application/manifest+json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex",
    },
  });
}
