import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { Logo } from "@/components/brand/logo";

export default function HomePage() {
  return (
    <main className="flex min-h-dvh flex-col bg-background px-6 py-10">
      <Logo size={48} withWordmark />

      <section className="mt-16 rounded-3xl bg-primary p-7 text-primary-foreground">
        <p className="text-sm opacity-80">Saldo de confianza</p>
        <p className="money mt-1 text-4xl font-bold">Ilimitado*</p>
        <p className="mt-6 text-xs opacity-70">
          *Sujeto a que pagues a tiempo.
        </p>
      </section>

      <section className="mt-4 rounded-3xl bg-card p-7">
        <div className="flex items-start gap-4">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <MessageCircle className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="font-bold">¿Le debes a Tomás?</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Abre el link personal que te mandó por WhatsApp. Ahí ves tu saldo,
              tus abonos y puedes planear cómo liquidar.
            </p>
          </div>
        </div>
      </section>

      <Link
        href="/admin"
        className="mt-auto pt-10 text-center text-xs text-muted-foreground underline-offset-4 hover:underline"
      >
        Acceso administrador
      </Link>
    </main>
  );
}
