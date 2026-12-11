"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, UserPlus, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/admin", label: "Inicio", icon: Home, match: (p: string) => p === "/admin" },
  {
    href: "/admin/deudores",
    label: "Deudores",
    icon: Users,
    match: (p: string) => p.startsWith("/admin/deudores") && p !== "/admin/deudores/nuevo",
  },
  {
    href: "/admin/deudores/nuevo",
    label: "Nuevo",
    icon: UserPlus,
    match: (p: string) => p === "/admin/deudores/nuevo",
  },
] as const;

/** Con Cache Components, la ruta actual solo existe en runtime: va dentro de <Suspense>. */
export function BottomNav() {
  return <BottomNavView pathname={usePathname()} />;
}

/** Versión sin estado activo para el shell estático (fallback del Suspense). */
export function BottomNavShell() {
  return <BottomNavView pathname="" />;
}

function BottomNavView({ pathname }: { pathname: string }) {
  return (
    <nav
      aria-label="Navegación del panel"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto flex max-w-3xl">
        {ITEMS.map(({ href, label, icon: Icon, match }) => {
          const active = match(pathname);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 py-2.5 text-xs font-medium text-muted-foreground transition-colors",
                  active && "text-primary",
                )}
              >
                <Icon className="size-5" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
