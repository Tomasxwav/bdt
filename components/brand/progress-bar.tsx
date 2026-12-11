import { cn } from "@/lib/utils";

export function ProgressBar({
  value,
  className,
  label,
  tone = "primary",
}: {
  /** 0–100 */
  value: number;
  className?: string;
  label?: string;
  tone?: "primary" | "gold" | "inverse";
}) {
  const pct = Math.min(100, Math.max(0, value));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-label={label}
      className={cn(
        "h-2 w-full overflow-hidden rounded-full",
        tone === "inverse" ? "bg-white/20" : "bg-mint",
        className,
      )}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-500",
          tone === "primary" && "bg-primary",
          tone === "gold" && "bg-gold",
          tone === "inverse" && "bg-gold",
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
