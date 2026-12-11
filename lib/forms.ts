import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { toast } from "sonner";

type Failure = { ok: false; error: string; fieldErrors?: Record<string, string> };

/** Pinta en el formulario los errores por campo que devolvió el servidor. */
export function applyServerErrors<T extends FieldValues>(result: Failure, setError: UseFormSetError<T>) {
  const fields = Object.entries(result.fieldErrors ?? {});
  for (const [name, message] of fields) {
    setError(name as Path<T>, { type: "server", message });
  }
  toast.error(result.error);
}
