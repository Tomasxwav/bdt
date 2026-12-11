import { formatMXN } from "@/lib/finance/money";
import { cn } from "@/lib/utils";

/** Monto en MXN con números tabulares. Los centavos van en tamaño menor. */
export function Money({
  cents,
  className,
  splitCents = false,
}: {
  cents: number;
  className?: string;
  /** Muestra ",56" más pequeño, como el saldo de una app bancaria */
  splitCents?: boolean;
}) {
  const text = formatMXN(cents);
  if (!splitCents) return <span className={cn("money", className)}>{text}</span>;
  const dot = text.lastIndexOf(".");
  return (
    <span className={cn("money", className)}>
      {text.slice(0, dot)}
      <span className="text-[0.55em] align-top">{text.slice(dot)}</span>
    </span>
  );
}
