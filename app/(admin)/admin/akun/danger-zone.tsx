"use client";

import { useActionState } from "react";
import { resetPasswordAction, deleteAkunAction, type FormState } from "./actions";
import {
  PrimaryButton,
  DangerButton,
  ErrorBanner,
  Field,
  inputCls,
} from "@/components/ui";

export function AkunDangerZone({
  userId,
  isSelf,
  targetName,
}: {
  userId: string;
  isSelf: boolean;
  targetName: string;
}) {
  const [pwState, pwAction, pwPending] = useActionState<FormState, FormData>(resetPasswordAction, undefined);
  const [delState, delAction, delPending] = useActionState<FormState, FormData>(deleteAkunAction, undefined);

  return (
    <div className="max-w-2xl space-y-6">
      <form action={pwAction}>
        <input type="hidden" name="userId" value={userId} />
        <Field label="Reset Kata Sandi" hint="minimal 6 karakter; pemilik akun akan diminta memakai sandi baru">
          <div className="flex gap-2">
            <input
              name="newPassword"
              required
              minLength={6}
              placeholder="Kata sandi baru"
              className={inputCls}
            />
            <PrimaryButton type="submit" pending={pwPending}>
              Reset
            </PrimaryButton>
          </div>
        </Field>
      </form>
      {pwState?.message ? <ErrorBanner message={pwState.message} /> : null}

      <div>
        <h3 className="mb-1 text-sm font-semibold text-red-700">Zona Berbahaya</h3>
        <p className="mb-2 text-xs text-neutral-500">
          Menonaktifkan akun secara permanen (soft delete): pemilik tidak bisa login lagi dan akun
          disembunyikan dari daftar. Data riwayat tetap tersimpan.
        </p>
        {isSelf ? (
          <p className="rounded-lg bg-neutral-100 px-3 py-2 text-xs text-neutral-500">
            Tidak bisa menonaktifkan akun sendiri.
          </p>
        ) : (
          <form
            action={delAction}
            onSubmit={(e) => {
              if (
                !window.confirm(
                  `Nonaktifkan permanen akun "${targetName}"? Pemilik tidak akan bisa login lagi.`,
                )
              ) {
                e.preventDefault();
              }
            }}
          >
            <input type="hidden" name="userId" value={userId} />
            <DangerButton type="submit" pending={delPending}>
              Nonaktifkan Akun
            </DangerButton>
          </form>
        )}
        {delState?.message ? <div className="mt-2"><ErrorBanner message={delState.message} /></div> : null}
      </div>
    </div>
  );
}

