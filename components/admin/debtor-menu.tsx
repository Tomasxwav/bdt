"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MoreVertical, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { deleteDebtor } from "@/server/actions/debtors";
import { ConfirmDialog } from "./confirm-dialog";

export function DebtorMenu({ debtorId, name }: { debtorId: string; name: string }) {
  const router = useRouter();
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon-lg" className="rounded-full" aria-label="Opciones del deudor" />}
        >
          <MoreVertical aria-hidden />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem className="py-2" onClick={() => router.push(`/admin/deudores/${debtorId}/editar`)}>
            <Pencil aria-hidden />
            Editar datos
          </DropdownMenuItem>
          <DropdownMenuItem className="py-2" variant="destructive" onClick={() => setConfirmDelete(true)}>
            <Trash2 aria-hidden />
            Eliminar
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`¿Eliminar a ${name}?`}
        description="Se borran también todas sus deudas, abonos y planes. Esto no se puede deshacer."
        confirmLabel="Eliminar para siempre"
        destructive
        onConfirm={async () => {
          const r = await deleteDebtor(debtorId);
          if (!r.ok) {
            toast.error(r.error);
            return false;
          }
          toast.success("Deudor eliminado");
          router.push("/admin/deudores");
          return true;
        }}
      />
    </>
  );
}
