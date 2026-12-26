"use client";

import { useActionState } from "react";
import { updateAkunAction, type FormState } from "./actions";
import {
  PrimaryButton,
  ErrorBanner,
  Field,
  inputCls,
  selectCls,
} from "@/components/ui";

type BranchOption = { id: string; name: string };
type Akun = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  role: "ADMIN" | "NASABAH";
  status: "ACTIVE" | "INACTIVE" | "PENDING";
  branchId: string | null;
};

export function AkunEditForm({
  akun,
  branches,
  isSelf,
}: {
  akun: Akun;
  branches: BranchOption[];
  isSelf: boolean;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateAkunAction, undefined);

  return (
    <form action={action} className="max-w-2xl">
      <input type="hidden" name="userId" value={akun.id} />

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nama Lengkap">
          <input name="name" required defaultValue={akun.name} className={inputCls} />
        </Field>
        <Field label="Nomor WhatsApp (login)">
          <input name="phone" required defaultValue={akun.phone} className={inputCls} />
        </Field>
        <Field label="Email (opsional)">
          <input name="email" type="email" defaultValue={akun.email ?? ""} className={inputCls} />
        </Field>
        <Field
          label="Role"
          hint={isSelf ? "tidak bisa diubah pada akun sendiri" : undefined}
        >
          <select
            name="role"
            defaultValue={akun.role}
            disabled={isSelf}
            className={selectCls}
          >
            <option value="ADMIN">Admin</option>
            <option value="NASABAH">Nasabah</option>
          </select>
        </Field>
        <Field
          label="Status"
          hint={isSelf ? "tidak bisa diubah pada akun sendiri" : undefined}
        >
          <select
            name="status"
            defaultValue={akun.status}
            disabled={isSelf}
            className={selectCls}
          >
            <option value="ACTIVE">Aktif</option>
            <option value="INACTIVE">Nonaktif</option>
            <option value="PENDING">Menunggu approval</option>
          </select>
        </Field>
        <Field label="Cabang" hint={akun.role === "NASABAH" ? "biasanya untuk Admin" : undefined}>
          <select name="branchId" defaultValue={akun.branchId ?? ""} className={selectCls}>
            <option value="">— Pusat (tanpa cabang) —</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {isSelf ? (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Ini akun kamu sendiri — role & status tidak bisa diubah di sini (pengaman admin terakhir).
        </p>
      ) : null}

      {state?.message ? (
        <div className="mt-3">
          <ErrorBanner message={state.message} />
        </div>
      ) : null}

      <div className="mt-4 flex gap-2">
        <PrimaryButton type="submit" pending={pending}>
          Simpan Perubahan
        </PrimaryButton>
      </div>
    </form>
  );
}
