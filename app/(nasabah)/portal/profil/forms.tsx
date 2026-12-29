"use client";

import { useActionState } from "react";
import { updateProfileAction, changePasswordAction, type FormState } from "../actions";
import { PrimaryButton, ErrorBanner, Field, inputCls, selectCls, textareaCls } from "@/components/ui";

export function ProfileForm({
  name,
  address,
  kecamatan,
  bankName,
  bankAccountNo,
  defaultMethod,
}: {
  name: string;
  address?: string | null;
  kecamatan?: string | null;
  bankName?: string | null;
  bankAccountNo?: string | null;
  defaultMethod: string;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfileAction, undefined);

  return (
    <form action={action} className="space-y-1 nb-card p-4">
      <h2 className="mb-2 text-sm font-semibold">Profil Dasar</h2>
      <Field label="Nama">
        <input name="name" required defaultValue={name} className={inputCls} />
      </Field>
      <Field label="Alamat">
        <textarea name="address" rows={2} defaultValue={address ?? ""} className={textareaCls} />
      </Field>
      <Field label="Kecamatan">
        <input name="kecamatan" defaultValue={kecamatan ?? ""} className={inputCls} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Bank">
          <input name="bankName" defaultValue={bankName ?? ""} className={inputCls} />
        </Field>
        <Field label="No. Rekening Bank">
          <input name="bankAccountNo" defaultValue={bankAccountNo ?? ""} className={inputCls} />
        </Field>
      </div>
      <Field label="Metode Pencairan Default">
        <select name="defaultMethod" defaultValue={defaultMethod} className={selectCls}>
          <option value="CASH">Tunai di lokasi</option>
          <option value="TRANSFER">Transfer bank</option>
        </select>
      </Field>
      {state?.message ? <ErrorBanner message={state.message} /> : null}
      <PrimaryButton type="submit" pending={pending}>Simpan Profil</PrimaryButton>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(changePasswordAction, undefined);

  return (
    <form action={action} className="space-y-3 nb-card p-4">
      <h2 className="mb-1 text-sm font-semibold">Ganti Kata Sandi</h2>
      <Field label="Kata Sandi Saat Ini">
        <input name="currentPassword" type="password" required className={inputCls} />
      </Field>
      <Field label="Kata Sandi Baru" hint="minimal 6 karakter">
        <input name="newPassword" type="password" required minLength={6} className={inputCls} />
      </Field>
      {state?.message ? <ErrorBanner message={state.message} /> : null}
      <PrimaryButton type="submit" pending={pending}>Ganti Kata Sandi</PrimaryButton>
    </form>
  );
}

