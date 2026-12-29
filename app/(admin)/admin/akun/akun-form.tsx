"use client";

import { useState, useActionState } from "react";
import Link from "next/link";
import { createAkunAction, type FormState } from "./actions";
import {
  PrimaryButton,
  SecondaryButton,
  ErrorBanner,
  Field,
  inputCls,
  selectCls,
} from "@/components/ui";
import { Magnetic } from "@/components/motion/Magnetic";

type BranchOption = { id: string; name: string };
type RoleOption = { name: string; label: string; area: "ADMIN" | "PORTAL" };

export function AkunForm({
  branches,
  roles,
}: {
  branches: BranchOption[];
  roles: RoleOption[];
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(createAkunAction, undefined);
  const defaultRole = roles.find((r) => r.area === "ADMIN") ?? roles[0];
  const [roleName, setRoleName] = useState<string>(defaultRole?.name ?? "");

  const selectedArea = roles.find((r) => r.name === roleName)?.area ?? "ADMIN";

  return (
    <form action={action} className="max-w-2xl">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Role">
          <select
            name="role"
            value={roleName}
            onChange={(e) => setRoleName(e.target.value)}
            className={selectCls}
          >
            {roles.map((r) => (
              <option key={r.name} value={r.name}>
                {r.label} ({r.area === "ADMIN" ? "panel admin" : "portal"})
              </option>
            ))}
          </select>
        </Field>
        <Field label="Nama Lengkap">
          <input name="name" required className={inputCls} placeholder="mis. Siti Aminah" />
        </Field>
        <Field label="Nomor WhatsApp (login)">
          <input name="phone" required className={inputCls} placeholder="0812345678" />
        </Field>
        <Field label="Email (opsional)">
          <input name="email" type="email" className={inputCls} />
        </Field>
        <Field label="Kata Sandi Awal" hint="minimal 6 karakter; bisa diganti sendiri nanti">
          <input name="password" required minLength={6} className={inputCls} />
        </Field>
        {selectedArea === "ADMIN" ? (
          <Field label="Cabang (opsional)">
            <select name="branchId" defaultValue="" className={selectCls}>
              <option value="">â€” Pusat (tanpa cabang) â€”</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </Field>
        ) : null}
      </div>

      {selectedArea === "PORTAL" ? (
        <p className="mt-3 rounded-xl border-2 border-ink bg-blue-100 px-3 py-2 text-xs font-medium text-ink shadow-sm">
          Role area Portal otomatis mendapat nomor rekening tabungan (BS-â€¦) dan langsung bisa
          masuk portal.
        </p>
      ) : null}

      {state?.message ? (
        <div className="mt-3">
          <ErrorBanner message={state.message} />
        </div>
      ) : null}

      <div className="mt-4 flex gap-2">
        <Magnetic className="flex-1">
          <PrimaryButton type="submit" pending={pending} className="w-full">
            Buat Akun
          </PrimaryButton>
        </Magnetic>
        <Link href="/admin/akun">
          <SecondaryButton type="button">Batal</SecondaryButton>
        </Link>
      </div>
    </form>
  );
}

