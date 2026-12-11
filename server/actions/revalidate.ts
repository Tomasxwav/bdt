import "server-only";
import { revalidatePath } from "next/cache";

/**
 * Después de cualquier escritura: invalida todas las rutas del panel y de
 * los deudores, para que no queden pantallas prefetcheadas con saldos viejos.
 */
export function revalidateAll() {
  revalidatePath("/admin", "layout");
  revalidatePath("/d/[token]", "layout");
}
