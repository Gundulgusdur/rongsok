"use client";

import { useActionState } from "react";
import { saveMachineAction, type FormState } from "./actions";
import { PrimaryButton, SecondaryButton, ErrorBanner, Field, inputCls, textareaCls } from "@/components/ui";
import Link from "next/link";

type MachineValues = {
  id?: string;
  modelName?: string;
  serialNo?: string | null;
  capacityMinKg?: string | null;
  capacityMaxKg?: string | null;
  powerType?: string | null;
  purchaseValue?: string | null;
  dpAmount?: string | null;
  purchaseDate?: Date | null;
  warrantyStatus?: string | null;
  warrantyUntil?: Date | null;
  notes?: string | null;
};

const dateOnly = (d?: Date | null) =>
  d ? new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(d) : "";

export function MachineForm({ values }: { values?: MachineValues }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveMachineAction, undefined);
  const isEdit = Boolean(values?.id);

  return (
    <form action={action} className="max-w-2xl space-y-1">
      {values?.id ? <input type="hidden" name="id" value={values.id} /> : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nama / Tipe Mesin">
          <input name="modelName" required defaultValue={values?.modelName ?? ""} className={inputCls} placeholder="mis. MB MC14 inch" />
        </Field>
        <Field label="Nomor Seri">
          <input name="serialNo" defaultValue={values?.serialNo ?? ""} className={inputCls} />
        </Field>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Kapasitas Min (kg/8 jam)">
          <input name="capacityMinKg" type="number" min={0} step={0.01} required defaultValue={values?.capacityMinKg ?? ""} className={inputCls} />
        </Field>
        <Field label="Kapasitas Maks (kg/8 jam)">
          <input name="capacityMaxKg" type="number" min={0} step={0.01} required defaultValue={values?.capacityMaxKg ?? ""} className={inputCls} />
        </Field>
      </div>

      <Field label="Penggerak / Motor">
        <input name="powerType" defaultValue={values?.powerType ?? ""} className={inputCls} placeholder="mis. Motor 10 HP 3 phase / diesel 22 PK" />
      </Field>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nilai Investasi (Rp)">
          <input name="purchaseValue" type="number" min={0} step={1000} defaultValue={values?.purchaseValue ?? ""} className={inputCls} />
        </Field>
        <Field label="DP (Rp)">
          <input name="dpAmount" type="number" min={0} step={1000} defaultValue={values?.dpAmount ?? ""} className={inputCls} />
        </Field>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Tanggal Beli">
          <input name="purchaseDate" type="date" defaultValue={dateOnly(values?.purchaseDate)} className={inputCls} />
        </Field>
        <Field label="Status Garansi">
          <input name="warrantyStatus" defaultValue={values?.warrantyStatus ?? ""} className={inputCls} placeholder="mis. Garansi servis gratis 1 tahun" />
        </Field>
      </div>

      <Field label="Garansi s/d">
        <input name="warrantyUntil" type="date" defaultValue={dateOnly(values?.warrantyUntil)} className={inputCls} />
      </Field>

      <Field label="Catatan">
        <textarea name="notes" rows={2} defaultValue={values?.notes ?? ""} className={textareaCls} />
      </Field>

      {state?.message ? <div className="pt-2"><ErrorBanner message={state.message} /></div> : null}

      <div className="flex gap-2 pt-2">
        <PrimaryButton type="submit" pending={pending}>{isEdit ? "Simpan Perubahan" : "Tambah Mesin"}</PrimaryButton>
        <Link href="/admin/mesin"><SecondaryButton type="button">Batal</SecondaryButton></Link>
      </div>
    </form>
  );
}

