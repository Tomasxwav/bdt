import { cn } from "@/lib/utils";

type LogoProps = {
  size?: number;
  className?: string;
  /** Muestra "Banco de Tomás" junto al isotipo */
  withWordmark?: boolean;
};

/** Isotipo BDT: cuadrado verde bóveda con un sello dorado. */
export function Logo({ size = 40, className, withWordmark = false }: LogoProps) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 72 72"
        role="img"
        aria-label="BDT"
        className="shrink-0"
      >
        <rect width="72" height="72" rx="18" className="fill-primary" />
        <text
          x="36"
          y="45"
          textAnchor="middle"
          fontSize="24"
          fontWeight="800"
          letterSpacing="1"
          className="fill-primary-foreground font-sans"
        >
          BDT
        </text>
        <circle cx="56" cy="16" r="6" className="fill-gold" />
      </svg>
      {withWordmark && (
        <span className="leading-tight font-bold tracking-tight">
          Banco de
          <br />
          Tomás
        </span>
      )}
    </span>
  );
}
