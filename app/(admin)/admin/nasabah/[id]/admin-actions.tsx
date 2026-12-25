"use client";

import { useActionState } from "react";
import { setStatusAction, resetPasswordAction, type FormState } from "../actions";
import { PrimaryButton, SecondaryButton, ErrorBanner, Field, inputCls } from "@/components/ui";

export function NasabahAdminActions({ userId, isActive }: { userId: string; isActive: boolean }) {
  const [statusState, statusAction, statusPending] = useActionState<FormState, FormData>(setStatusAction, undefined);
  const [pwState, pwAction, pwPending] = useActionState<FormState, FormData>(resetPasswordAction, undefined);

  return (
    <div className="space-y-3">
      <form action={statusAction} className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="userId" value={userId} />
        <input type="hidden" name="status" value={isActive ? "INACTIVE" : "ACTIVE"} />
        {statusPending ? null : (
          <SecondaryButton type="submit">
            {isActive ? "Nonaktifkan Akun" : "Aktifkan Akun"}
          </SecondaryButton>
        )}
      </form>
      {statusState?.message ? <ErrorBanner message={statusState.message} /> : null}

      <form action={pwAction}>
        <input type="hidden" name="userId" value={userId} />
        <Field label="Reset Kata Sandi" hint="minimal 6 karakter">
          <div className="flex gap-2">
            <input name="newPassword" required minLength={6} placeholder="Kata sandi baru" className={inputCls} />
            <PrimaryButton type="submit" pending={pwPending}>Reset</PrimaryButton>
          </div>
        </Field>
      </form>
      {pwState?.message ? <ErrorBanner message={pwState.message} /> : null}
    </div>
  );
}