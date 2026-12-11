import "dotenv/config";
import { defineConfig } from "prisma/config";

// Las migraciones usan la conexión directa (sin pooler). En Vercel + Neon,
// la integración crea DATABASE_URL (pooled) y DATABASE_URL_UNPOOLED.
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL,
  },
});
