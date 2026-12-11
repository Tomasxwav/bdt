// Datos de ejemplo para desarrollo local: `pnpm db:seed`
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaNeon } from "@prisma/adapter-neon";
import { nanoid } from "nanoid";
import { PrismaClient } from "../lib/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("Falta DATABASE_URL");

const adapter = new URL(connectionString).hostname.endsWith(".neon.tech")
  ? new PrismaNeon({ connectionString })
  : new PrismaPg({ connectionString });
const db = new PrismaClient({ adapter });

async function main() {
  if ((await db.debtor.count()) > 0) {
    console.log("Ya hay deudores; no se siembra nada.");
    return;
  }

  const debtor = await db.debtor.create({
    data: {
      name: "Juan López",
      nickname: "Juanito",
      accessToken: nanoid(24),
      notes: "Deudor de prueba",
      debts: {
        create: [
          {
            concept: "Boletos del concierto",
            amountCents: 320000,
            lentAt: new Date("2026-09-15"),
            dueDate: new Date("2027-01-31"),
            payments: {
              create: [
                { amountCents: 120000, paidAt: new Date("2026-11-22"), method: "CASH" },
                { amountCents: 50000, paidAt: new Date("2026-12-08"), method: "TRANSFER" },
              ],
            },
          },
          {
            concept: "Préstamo para la renta",
            amountCents: 600000,
            lentAt: new Date("2026-10-01"),
          },
        ],
      },
    },
  });

  console.log(`Deudor de prueba creado: /d/${debtor.accessToken}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
