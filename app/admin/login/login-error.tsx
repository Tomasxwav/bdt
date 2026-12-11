"use client";

import { useSearchParams } from "next/navigation";

const MESSAGES: Record<string, string> = {
  not_admin:
    "Esa cuenta no tiene llave de la bóveda. Aquí solo entra Tomás. Si debes dinero, usa el link que te mandó.",
};

export function LoginError() {
  const error = useSearchParams().get("error");
  if (!error) return null;
  return (
    <p
      role="alert"
      className="mt-6 rounded-2xl bg-destructive/10 px-4 py-3 text-sm text-destructive"
    >
      {MESSAGES[error] ?? "No se pudo iniciar sesión. Intenta de nuevo."}
    </p>
  );
}
