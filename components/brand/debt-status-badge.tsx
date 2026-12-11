import type { DebtStatus } from "@/lib/finance/balance";
import { cn } from "@/lib/utils";

const STYLES: Record<DebtStatus, { label: string; className: string }> = {
  ACTIVE: { label: "Activa", className: "bg-accent text-accent-foreground" },
  OVERDUE: { label: "Vencida", className: "bg-destructive/10 text-destructive" },
  PAID: { label: "Liquidada", className: "bg-gold/20 text-gold-foreground" },
  FORGIVEN: { label: "Perdonada", className: "bg-muted text-muted-foreground" },
};

export function DebtStatusBadge({ status, className }: { status: DebtStatus; className?: string }) {
  const s = STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        s.className,
        className,
      )}
    >
      {s.label}
    </span>
  );
}
