/** Compara contra ADMIN_EMAIL sin distinguir mayúsculas ni espacios. */
export function isAdminEmail(email: unknown): boolean {
  const admin = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!admin || typeof email !== "string") return false;
  return email.trim().toLowerCase() === admin;
}
