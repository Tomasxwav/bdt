/**
 * Genera los íconos PNG de la PWA en public/icons a partir del isotipo de BDT.
 * Correr cuando cambie el logo:  pnpm icons
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

const VAULT = "#0b6e4f";
const GOLD = "#f5b700";
const PAPER = "#ffffff";

const fontPath = path.join(
  process.cwd(),
  "node_modules/@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-800-normal.woff",
);

type Variant = {
  file: string;
  size: number;
  /** "rounded": el cuadrado redondeado sobre transparente (favicon, "any").
   *  "full": fondo completo; el sistema recorta (Apple, maskable). */
  shape: "rounded" | "full";
  /** Escala del contenido; maskable necesita zona segura (~80 %). */
  scale: number;
};

const VARIANTS: Variant[] = [
  { file: "icon-192.png", size: 192, shape: "rounded", scale: 1 },
  { file: "icon-512.png", size: 512, shape: "rounded", scale: 1 },
  { file: "maskable-512.png", size: 512, shape: "full", scale: 0.78 },
  { file: "apple-touch-icon.png", size: 180, shape: "full", scale: 0.9 },
  { file: "favicon-32.png", size: 32, shape: "rounded", scale: 1 },
];

function Mark({ size, shape, scale }: Variant) {
  const s = size * scale; // lado del "cuadrado" lógico del isotipo (viewBox 72)
  const u = s / 72;
  return (
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: shape === "full" ? VAULT : "transparent",
      }}
    >
      <div
        style={{
          position: "relative",
          width: s,
          height: s,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: VAULT,
          borderRadius: shape === "rounded" ? 18 * u : 0,
        }}
      >
        <span
          style={{
            color: PAPER,
            fontFamily: "Jakarta",
            fontWeight: 800,
            fontSize: 25 * u,
            letterSpacing: 1 * u,
            marginTop: 2 * u,
          }}
        >
          BDT
        </span>
        <div
          style={{
            position: "absolute",
            top: 10 * u,
            right: 10 * u,
            width: 12 * u,
            height: 12 * u,
            borderRadius: 999,
            background: GOLD,
          }}
        />
      </div>
    </div>
  );
}

async function main() {
  const font = await readFile(fontPath);
  const outDir = path.join(process.cwd(), "public/icons");
  await mkdir(outDir, { recursive: true });

  for (const v of VARIANTS) {
    const res = new ImageResponse(<Mark {...v} />, {
      width: v.size,
      height: v.size,
      fonts: [{ name: "Jakarta", data: font, weight: 800, style: "normal" }],
    });
    await writeFile(path.join(outDir, v.file), Buffer.from(await res.arrayBuffer()));
    console.log("✓", v.file);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
