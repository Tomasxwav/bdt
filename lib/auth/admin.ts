import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./index";
import { isAdminEmail } from "./admin-email";

export type Admin = { id: string; name: string; email: string; image: string | null };

/** Devuelve el admin si hay sesión válida de ADMIN_EMAIL; si no, null. */
export async function getAdmin(): Promise<Admin | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const { user } = session;
  // Defensa en profundidad: aunque validateUserInfo ya filtra en el login,
  // cada lectura vuelve a comprobar el correo y que Google lo haya verificado.
  if (!user.emailVerified || !isAdminEmail(user.email)) return null;
  return { id: user.id, name: user.name, email: user.email, image: user.image ?? null };
}

/**
 * Data Access Layer: llamar al inicio de cada página de /admin y de cada
 * Server Action de escritura. Redirige al login si no hay sesión de admin.
 */
export async function requireAdmin(): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}
