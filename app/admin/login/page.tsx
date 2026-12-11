import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { getAdmin } from "@/lib/auth/admin";
import { GoogleSignInButton } from "./google-sign-in-button";
import { LoginError } from "./login-error";

export const metadata: Metadata = { title: "Acceso administrador" };

export default function AdminLoginPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-6">
      <Suspense>
        <RedirectIfAdmin />
      </Suspense>
      <div className="w-full max-w-sm rounded-3xl bg-card p-8 shadow-sm">
        <Logo size={56} withWordmark />
        <h1 className="mt-8 text-2xl font-bold tracking-tight">Acceso a la bóveda</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Solo para el administrador. Si alguien te mandó un link de BDT, ábrelo
          directo: no necesitas iniciar sesión.
        </p>
        <Suspense>
          <LoginError />
        </Suspense>
        <GoogleSignInButton />
      </div>
    </main>
  );
}

async function RedirectIfAdmin() {
  if (await getAdmin()) redirect("/admin");
  return null;
}
