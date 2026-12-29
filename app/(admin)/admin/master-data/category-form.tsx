"use client";

import { useActionState } from "react";
import { saveCategory, type FormState } from "./actions";
import { PrimaryButton, SecondaryButton, ErrorBanner, Field, inputCls, selectCls, textareaCls } from "@/components/ui";
import Link from "next/link";

type CategoryValues = {
  id?: string;
  name?: string;
  polymerCode?: string;
  color?: string | null;
  stage?: string;
  description?: string | null;
  isActive?: boolean;
  sortOrder?: number;
};

export function CategoryForm({ values }: { values?: CategoryValues }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCategory, undefined);
  const isEdit = Boolean(values?.id);

  return (
    <form action={action} className="max-w-xl">
      {values?.id ? <input type="hidden" name="id" value={values.id} /> : null}

      <Field label="Nama Kategori">
        <input
          name="name"
          required
          defaultValue={values?.name ?? ""}
          placeholder="mis. PET Bening (Terpilah)"
          className={inputCls}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Jenis (Polimer)">
          <select name="polymerCode" defaultValue={values?.polymerCode ?? "PET"} className={selectCls}>
            <option value="PET">PET</option>
            <option value="PP">PP</option>
            <option value="LD">LD</option>
            <option value="HDPE">HDPE</option>
            <option value="RESIDU">RESIDU</option>
          </select>
        </Field>
        <Field label="Tahap">
          <select name="stage" defaultValue={values?.stage ?? "SORTED"} className={selectCls}>
            <option value="RAW">RAW (belum sortasi)</option>
            <option value="SORTED">SORTED (terpilah)</option>
            <option value="FLAKES">FLAKES (cacahan)</option>
          </select>
        </Field>
      </div>

      <Field label="Warna / Sub-kategori" hint="kosongkan bila tidak relevan (mis. LD/HDPE/Residu)">
        <input name="color" defaultValue={values?.color ?? ""} placeholder="mis. Bening" className={inputCls} />
      </Field>

      <Field label="Deskripsi / Panduan Singkat">
        <textarea name="description" rows={2} defaultValue={values?.description ?? ""} className={textareaCls} />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Urutan Tampil">
          <input name="sortOrder" type="number" min={0} defaultValue={values?.sortOrder ?? 0} className={inputCls} />
        </Field>
        <Field label="Status">
          <label className="flex items-center gap-2 pt-2 text-sm">
            <input type="checkbox" name="isActive" defaultChecked={values?.isActive ?? true} className="h-4 w-4" />
            Aktif
          </label>
        </Field>
      </div>

      {state?.message ? <div className="mb-3"><ErrorBanner message={state.message} /></div> : null}

      <div className="flex gap-2">
        <PrimaryButton type="submit" pending={pending}>
          {isEdit ? "Simpan Perubahan" : "Tambah Kategori"}
        </PrimaryButton>
        <Link href="/admin/master-data">
          <SecondaryButton type="button">Batal</SecondaryButton>
        </Link>
      </div>
    </form>
  );
}

