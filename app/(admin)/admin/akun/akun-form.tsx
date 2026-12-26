"use client";

import { useState } from "react";
import { useActionState } from "react";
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

type BranchOption = { id: string; name: string };

export function AkunForm({ branches }: { branches: BranchOption[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createAkunAction, undefined);
  const [role, setRole] = useState<"ADMIN" | "NASABAH">("ADMIN");

  return (
    <form action={action} className="max-w-2xl">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Role">
          <select
            name="role"
            value={role}
            onChange={(e) => setRole(e.target.value === "NASABAH" ? "NASABAH" : "ADMIN")}
            className={selectCls}
          >
            <option value="ADMIN">Admin (akses panel admin)</option>
            <option value="NASABAH">Nasabah (akses portal penabung)</option>
          </select>
        </Field>
        <Field label="Nama Lengkap">
          <input name="name" required className={inputCls} placeholder="mis. Budi Santoso" />
        </Field>
        <Field label="Nomor WhatsApp (login)">
          <input name="phone" required className={inputCls} placeholder="0812345678" />
        </Field>
        <Field label="Email (opsional)">
          <input name="email" type="email" className={inputCls} />
        </Field>
        <Field label="Kata Sandi Awal" hint="minimal 6 karakter">
          <input name="password" required minLength={6} className={inputCls} />
        </Field>
        {role === "ADMIN" ? (
          <Field label="Cabang (opsional)">
            <select name="branchId" defaultValue="" className={selectCls}>
              <option value="">— Pusat (tanpa cabang) —</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </Field>
        ) : null}
      </div>

      {role === "NASABAH" ? (
        <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
          Akun Nasabah otomatis mendapat nomor rekening tabungan (BS-0001, …) dan langsung bisa
          masuk portal.
        </p>
      ) : null}

      {state?.message ? (
        <div className="mt-3">
          <ErrorBanner message={state.message} />
        </div>
      ) : null}

      <div className="mt-4 flex gap-2">
        <PrimaryButton type="submit" pending={pending}>
          Buat Akun
        </PrimaryButton>
        <Link href="/admin/akun">
          <SecondaryButton type="button">Batal</SecondaryButton>
        </Link>
      </div>
    </form>
  );
}
