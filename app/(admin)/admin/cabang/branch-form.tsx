"use client";

import { useActionState } from "react";
import { saveBranchAction, type FormState } from "./actions";
import { PrimaryButton, SecondaryButton, ErrorBanner, Field, inputCls, textareaCls } from "@/components/ui";
import Link from "next/link";

type BranchValues = { id?: string; code?: string; name?: string; address?: string | null };

export function BranchForm({ values }: { values?: BranchValues }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveBranchAction, undefined);
  const isEdit = Boolean(values?.id);

  return (
    <form action={action} className="max-w-md space-y-1">
      {values?.id ? <input type="hidden" name="id" value={values.id} /> : null}
      <Field label="Kode Cabang">
        <input name="code" required defaultValue={values?.code ?? ""} className={inputCls} placeholder="mis. BS02" />
      </Field>
      <Field label="Nama Cabang">
        <input name="name" required defaultValue={values?.name ?? ""} className={inputCls} placeholder="mis. Bank Sampah Bekasi" />
      </Field>
      <Field label="Alamat">
        <textarea name="address" rows={2} defaultValue={values?.address ?? ""} className={textareaCls} />
      </Field>
      {state?.message ? <div className="pt-2"><ErrorBanner message={state.message} /></div> : null}
      <div className="flex gap-2 pt-2">
        <PrimaryButton type="submit" pending={pending}>{isEdit ? "Simpan Perubahan" : "Tambah Cabang"}</PrimaryButton>
        <Link href="/admin/cabang"><SecondaryButton type="button">Batal</SecondaryButton></Link>
      </div>
    </form>
  );
}

