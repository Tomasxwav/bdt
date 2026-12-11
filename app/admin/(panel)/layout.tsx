import { Suspense } from "react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { BottomNav, BottomNavShell } from "@/components/admin/bottom-nav";
import { AdminBadge, AdminBadgeSkeleton } from "./admin-badge";

export default function AdminPanelLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-10 border-b border-border/60 bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4">
          <Link href="/admin" aria-label="Inicio del panel">
            <Logo size={36} />
          </Link>
          <Suspense fallback={<AdminBadgeSkeleton />}>
            <AdminBadge />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 pt-6 pb-28">{children}</main>
      <Suspense fallback={<BottomNavShell />}>
        <BottomNav />
      </Suspense>
    </div>
  );
}
