import { formatDateOnly, type DateOnly } from "@/lib/finance/dates";
import { formatMXN } from "@/lib/finance/money";
import type { PlanPayment } from "@/lib/finance/planner";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];
const MAX_MONTHS = 12;

type Month = { key: string; y: number; m: number; byDay: Map<number, PlanPayment> };

function groupByMonth(payments: readonly PlanPayment[]): Month[] {
  const months = new Map<string, Month>();
  for (const p of payments) {
    const key = p.date.slice(0, 7);
    let month = months.get(key);
    if (!month) {
      const [y, m] = key.split("-").map(Number);
      month = { key, y, m, byDay: new Map() };
      months.set(key, month);
    }
    month.byDay.set(Number(p.date.slice(8, 10)), p);
  }
  return [...months.values()];
}

/** Mini calendarios por mes con los días de abono marcados. */
export function PlanCalendar({ payments, today }: { payments: readonly PlanPayment[]; today: DateOnly }) {
  const months = groupByMonth(payments);
  const shown = months.slice(0, MAX_MONTHS);

  return (
    <div>
      <div className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2 [scrollbar-width:thin]">
        {shown.map((month) => (
          <MonthGrid key={month.key} month={month} today={today} />
        ))}
        {months.length > MAX_MONTHS && (
          <div className="flex w-28 shrink-0 snap-start items-center justify-center rounded-2xl bg-background p-3 text-center text-sm text-muted-foreground">
            +{months.length - MAX_MONTHS} meses más
          </div>
        )}
      </div>
    </div>
  );
}

function MonthGrid({ month, today }: { month: Month; today: DateOnly }) {
  const first = new Date(Date.UTC(month.y, month.m - 1, 1));
  const offset = (first.getUTCDay() + 6) % 7; // lunes = 0
  const days = new Date(Date.UTC(month.y, month.m, 0)).getUTCDate();
  const label = formatDateOnly(`${month.key}-01`, "MMMM yyyy");

  return (
    <figure className="w-[15.5rem] shrink-0 snap-start rounded-2xl bg-background p-3">
      <figcaption className="mb-2 text-sm font-semibold capitalize">{label}</figcaption>
      <div className="grid grid-cols-7 gap-y-1 text-center text-[11px]">
        {WEEKDAYS.map((d, i) => (
          <span key={i} className="pb-1 font-medium text-muted-foreground" aria-hidden>
            {d}
          </span>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <span key={`e${i}`} aria-hidden />
        ))}
        {Array.from({ length: days }, (_, i) => {
          const day = i + 1;
          const date = `${month.key}-${String(day).padStart(2, "0")}`;
          const payment = month.byDay.get(day);
          return (
            <span
              key={day}
              title={payment ? `Abono ${payment.n}: ${formatMXN(payment.amountCents)}` : undefined}
              className={cn(
                "mx-auto flex size-7 items-center justify-center rounded-full",
                payment && "bg-gold font-bold text-gold-foreground",
                !payment && date === today && "ring-1 ring-primary",
                !payment && date < today && "text-muted-foreground/50",
              )}
            >
              {payment && <span className="sr-only">Abono el </span>}
              {day}
            </span>
          );
        })}
      </div>
    </figure>
  );
}
