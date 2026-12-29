"use client";

import { useState, useActionState } from "react";
import Link from "next/link";
import { MENUS, type MenuArea } from "@/lib/menu";
import { createRoleAction, updateRoleAction, type FormState } from "./actions";
import { PrimaryButton, SecondaryButton, ErrorBanner, Field, inputCls, selectCls } from "@/components/ui";

export type RoleFormProps = {
  role?: {
    id: string;
    name: string;
    label: string;
    area: MenuArea;
    permissions: readonly string[];
    isSystem: boolean;
  };
};

export function RoleForm({ role }: RoleFormProps) {
  const isEdit = Boolean(role);
  const [area, setArea] = useState<MenuArea>(role?.area ?? "ADMIN");
  const [perms, setPerms] = useState<string[]>(role?.permissions ? [...role.permissions] : []);
  const [state, action, pending] = useActionState<FormState, FormData>(
    isEdit ? updateRoleAction : createRoleAction,
    undefined,
  );

  const areaMenus = MENUS.filter((m) => m.area === area);

  function changeArea(next: MenuArea) {
    setArea(next);
    // buang izin yang bukan milik area baru
    setPerms((prev) => prev.filter((k) => MENUS.find((m) => m.key === k)?.area === next));
  }

  function toggle(key: string) {
    setPerms((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  }

  return (
    <form action={action} className="max-w-2xl">
      {isEdit ? <input type="hidden" name="id" value={role!.id} /> : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nama (kunci)" hint="huruf besar, mis. OPERATOR â€” dipakai sistem">
          <input
            name="name"
            required
            defaultValue={role?.name ?? ""}
            placeholder="OPERATOR"
            className={inputCls}
          />
        </Field>
        <Field label="Label (tampilan)">
          <input
            name="label"
            required
            defaultValue={role?.label ?? ""}
            placeholder="mis. Operator Produksi"
            className={inputCls}
          />
        </Field>
        <Field label="Area Akses" hint="tentukan masuk panel admin atau portal penabung">
          <select
            name="area"
            value={area}
            onChange={(e) => changeArea(e.target.value === "PORTAL" ? "PORTAL" : "ADMIN")}
            className={selectCls}
          >
            <option value="ADMIN">Panel Admin (/admin)</option>
            <option value="PORTAL">Portal Penabung (/portal)</option>
          </select>
        </Field>
      </div>

      <div className="mt-4">
        <p className="mb-2 text-xs font-bold text-ink">
          Hak Akses Menu ({perms.length} dipilih)
        </p>
        <div className="grid gap-1.5 sm:grid-cols-2">
          {areaMenus.map((m) => (
            <label
              key={m.key}
              className={`flex items-center gap-2 rounded-xl border-2 px-3 py-2 text-sm transition ${
                perms.includes(m.key)
                  ? "border-ink bg-emerald-200 font-bold text-ink shadow-sm"
                  : "border-ink/30 bg-surface text-neutral-600"
              }`}
            >
              <input
                type="checkbox"
                name="perm"
                value={m.key}
                checked={perms.includes(m.key)}
                onChange={() => toggle(m.key)}
                className="accent-emerald-600"
              />
              <span aria-hidden>{m.icon}</span>
              {m.label}
            </label>
          ))}
        </div>
      </div>

      {isEdit && role?.isSystem ? (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Role bawaan sistem â€” boleh diubah label & izinnya, tapi tidak bisa dihapus.
        </p>
      ) : null}

      {state?.message ? (
        <div className="mt-3">
          <ErrorBanner message={state.message} />
        </div>
      ) : null}

      <div className="mt-4 flex gap-2">
        <PrimaryButton type="submit" pending={pending}>
          {isEdit ? "Simpan Role" : "Buat Role"}
        </PrimaryButton>
        <Link href="/admin/roles">
          <SecondaryButton type="button">Batal</SecondaryButton>
        </Link>
      </div>
    </form>
  );
}

