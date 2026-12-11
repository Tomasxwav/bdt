"use client";

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatDateOnly, type DateOnly } from "@/lib/finance/dates";
import { formatMXN } from "@/lib/finance/money";
import type { PlanPayment } from "@/lib/finance/planner";

type Point = { t: number; date: DateOnly; balance: number; n: number | null; amount: number | null };

const toTime = (d: DateOnly) => Date.parse(`${d}T00:00:00Z`);

const wholePesos = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  maximumFractionDigits: 0,
});

/** Primeros de mes dentro del rango, espaciados para que quepan ~5 etiquetas. */
function monthTicks(from: number, to: number): number[] {
  const start = new Date(from);
  const ticks: number[] = [];
  // Date.UTC normaliza meses desbordados (mes 12 → enero del año siguiente)
  for (let k = 1; ; k++) {
    const t = Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + k, 1);
    if (t > to) break;
    ticks.push(t);
  }
  const step = Math.max(1, Math.ceil(ticks.length / 5));
  return ticks.filter((_, i) => i % step === 0);
}

/**
 * Cómo baja el saldo con cada abono (escalón: el saldo cambia solo el día
 * del abono). Una sola serie: sin leyenda; el título la explica.
 */
export function BalanceChart({
  balanceCents,
  startDate,
  payments,
}: {
  balanceCents: number;
  startDate: DateOnly;
  payments: readonly PlanPayment[];
}) {
  const data: Point[] = [
    { t: toTime(startDate), date: startDate, balance: balanceCents, n: null, amount: null },
    ...payments.map((p) => ({
      t: toTime(p.date),
      date: p.date,
      balance: p.balanceAfterCents,
      n: p.n,
      amount: p.amountCents,
    })),
  ];
  const from = data[0].t;
  const to = data.at(-1)!.t;

  return (
    <div className="h-48 w-full" role="img" aria-label={`Tu saldo baja de ${formatMXN(balanceCents)} a $0 en ${payments.length} abonos`}>
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 320, height: 192 }}>
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeWidth={1} />
          <XAxis
            dataKey="t"
            type="number"
            scale="time"
            domain={[from, to]}
            ticks={monthTicks(from, to)}
            tickFormatter={(t: number) =>
              formatDateOnly(new Date(t).toISOString().slice(0, 10), "MMM").replace(/^\w/, (c) => c.toUpperCase())
            }
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            axisLine={false}
            tickLine={false}
            minTickGap={8}
          />
          <YAxis
            dataKey="balance"
            domain={[0, balanceCents]}
            ticks={[0, Math.round(balanceCents / 2), balanceCents]}
            tickFormatter={(c: number) => wholePesos.format(Math.round(c / 100))}
            tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
            axisLine={false}
            tickLine={false}
            width={Math.max(48, wholePesos.format(balanceCents / 100).length * 7 + 4)}
          />
          <Tooltip
            cursor={{ stroke: "var(--muted-foreground)", strokeWidth: 1 }}
            content={({ active, payload }) => {
              const p = payload?.[0]?.payload as Point | undefined;
              if (!active || !p) return null;
              return (
                <div className="rounded-xl bg-ink px-3 py-2 text-xs text-white shadow-lg">
                  <p className="font-semibold">{formatDateOnly(p.date)}</p>
                  {p.n && p.amount !== null && (
                    <p className="text-white/80">
                      Abono {p.n}: {formatMXN(p.amount)}
                    </p>
                  )}
                  <p className="mt-0.5">
                    Saldo: <span className="font-bold tabular-nums">{formatMXN(p.balance)}</span>
                  </p>
                </div>
              );
            }}
          />
          <Area
            type="stepAfter"
            dataKey="balance"
            stroke="var(--primary)"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            fill="var(--primary)"
            fillOpacity={0.1}
            activeDot={{ r: 5, fill: "var(--primary)", stroke: "var(--card)", strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
