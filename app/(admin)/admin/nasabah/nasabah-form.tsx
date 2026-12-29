"use client";

import { useActionState } from "react";
import { registerAction, type FormState } from "./actions";
import { PrimaryButton, SecondaryButton, ErrorBanner, Field, inputCls, selectCls, textareaCls } from "@/components/ui";
import Link from "next/link";

export function NasabahForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(registerAction, undefined);

  return (
    <form action={action} className="max-w-2xl">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nama Lengkap">
          <input name="name" required className={inputCls} placeholder="mis. Siti Aminah" />
        </Field>
        <Field label="Nomor WhatsApp (login)">
          <input name="phone" required className={inputCls} placeholder="0812345678" />
        </Field>
        <Field label="Email (opsional)">
          <input name="email" type="email" className={inputCls} />
        </Field>
        <Field label="Kata Sandi Awal" hint="minimal 6 karakter; bisa diganti sendiri di portal">
          <input name="password" required minLength={6} className={inputCls} />
        </Field>
        <Field label="NIK (opsional)">
          <input name="nik" className={inputCls} />
        </Field>
        <Field label="Nomor Rekening Tabungan" hint="kosongkan = otomatis (BS-0001, ...)">
          <input name="accountNo" className={inputCls} placeholder="BS-0002" />
        </Field>
      </div>

      <Field label="Alamat">
        <textarea name="address" rows={2} className={textareaCls} />
      </Field>

      <Field label="Kecamatan" hint="untuk analisa sebaran area & ekspansi">
        <input name="kecamatan" className={inputCls} placeholder="mis. Kasihan / Bantul" />
      </Field>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Bank (opsional)">
          <input name="bankName" className={inputCls} placeholder="mis. BCA" />
        </Field>
        <Field label="No. Rekening Bank (opsional)">
          <input name="bankAccountNo" className={inputCls} />
        </Field>
      </div>

      <Field label="Metode Pencairan Default">
        <select name="defaultMethod" defaultValue="CASH" className={selectCls}>
          <option value="CASH">Tunai di lokasi</option>
          <option value="TRANSFER">Transfer bank</option>
        </select>
      </Field>

      {state?.message ? <div className="mb-3"><ErrorBanner message={state.message} /></div> : null}

      <div className="flex gap-2">
        <PrimaryButton type="submit" pending={pending}>Daftarkan Nasabah</PrimaryButton>
        <Link href="/admin/nasabah">
          <SecondaryButton type="button">Batal</SecondaryButton>
        </Link>
      </div>
    </form>
  );
}

