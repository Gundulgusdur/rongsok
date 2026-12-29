"use client";

import { useState, useActionState } from "react";
import { updateAkunAction, type FormState } from "./actions";
import {
  PrimaryButton,
  ErrorBanner,
  Field,
  inputCls,
  selectCls,
} from "@/components/ui";

type BranchOption = { id: string; name: string };
type RoleOption = { name: string; label: string; area: "ADMIN" | "PORTAL" };
type Akun = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  role: string;
  branchId: string | null;
};

export function AkunEditForm({
  akun,
  branches,
  roles,
  isSelf,
}: {
  akun: Akun;
  branches: BranchOption[];
  roles: RoleOption[];
  isSelf: boolean;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateAkunAction, undefined);
  const [roleName, setRoleName] = useState<string>(akun.role);

  const selectedArea = roles.find((r) => r.name === roleName)?.area ?? "ADMIN";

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
            value={roleName}
            onChange={(e) => setRoleName(e.target.value)}
            disabled={isSelf}
            className={selectCls}
          >
            {roles.map((r) => (
              <option key={r.name} value={r.name}>
                {r.label} ({r.area === "ADMIN" ? "panel admin" : "portal"})
              </option>
            ))}
          </select>
        </Field>
        <Field label="Cabang" hint={selectedArea === "PORTAL" ? "biasanya untuk role admin" : undefined}>
          <select name="branchId" defaultValue={akun.branchId ?? ""} className={selectCls}>
            <option value="">â€” Pusat (tanpa cabang) â€”</option>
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
          Ini akun kamu sendiri â€” role tidak bisa diubah di sini (pengaman admin).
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

