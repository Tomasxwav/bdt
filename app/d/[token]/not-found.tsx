import { LinkIcon } from "lucide-react";
import { Logo } from "@/components/brand/logo";

export default function DebtorNotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-6 py-10">
      <Logo size={44} withWordmark />
      <div className="mt-16">
        <span className="flex size-14 items-center justify-center rounded-full bg-accent text-accent-foreground">
          <LinkIcon className="size-6" aria-hidden />
        </span>
        <h1 className="mt-6 text-2xl font-bold tracking-tight">Este link ya no abre la bóveda</h1>
        <p className="mt-2 text-muted-foreground">
          Puede que Tomás haya generado uno nuevo o que el link esté incompleto. Pídele que te lo
          mande otra vez por WhatsApp.
        </p>
      </div>
    </main>
  );
}
