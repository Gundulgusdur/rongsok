"use client";

import { useActionState } from "react";
import { deleteRoleAction, type FormState } from "./actions";
import { DangerButton, ErrorBanner } from "@/components/ui";

export function RoleDeleteZone({ id, label }: { id: string; label: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(deleteRoleAction, undefined);

  return (
    <form
      action={action}
      onSubmit={(e) => {
        if (
          !window.confirm(
            `Hapus role "${label}"? Role yang masih dipakai akun tidak bisa dihapus.`,
          )
        ) {
          e.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      <DangerButton type="submit" pending={pending}>
        Hapus Role
      </DangerButton>
      {state?.message ? (
        <div className="mt-2">
          <ErrorBanner message={state.message} />
        </div>
      ) : null}
    </form>
  );
}

