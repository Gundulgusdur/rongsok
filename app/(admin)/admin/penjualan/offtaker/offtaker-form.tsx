"use client";

import { useActionState } from "react";
import { saveOfftakerAction, type FormState } from "../actions";
import { PrimaryButton, SecondaryButton, ErrorBanner, Field, inputCls, textareaCls } from "@/components/ui";
import Link from "next/link";

type Values = {
  id?: string;
  name?: string;
  contactPhone?: string | null;
  address?: string | null;
  qcSpecs?: string | null;
  freePickupZones?: string[];
  truckCapacityKg?: string | null;
  isActive?: boolean;
};

export function OfftakerForm({ values }: { values?: Values }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveOfftakerAction, undefined);
  const isEdit = Boolean(values?.id);

  return (
    <form action={action} className="max-w-xl space-y-1">
      {values?.id ? <input type="hidden" name="id" value={values.id} /> : null}

      <Field label="Nama Offtaker">
        <input name="name" required defaultValue={values?.name ?? ""} className={inputCls} placeholder="mis. PT. Majestic Buana Group" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Kontak (WA/Telp)">
          <input name="contactPhone" defaultValue={values?.contactPhone ?? ""} className={inputCls} />
        </Field>
        <Field label="Kapasitas Armada (kg)" hint="validasi muatan surat jalan">
          <input name="truckCapacityKg" type="number" min={0} step={100} defaultValue={values?.truckCapacityKg ?? ""} className={inputCls} placeholder="20000" />
        </Field>
      </div>
      <Field label="Alamat">
        <textarea name="address" rows={2} defaultValue={values?.address ?? ""} className={textareaCls} />
      </Field>
      <Field label="Spesifikasi / Kriteria QC" hint="standar pembelian 100%, kebersihan, kadar air">
        <textarea name="qcSpecs" rows={2} defaultValue={values?.qcSpecs ?? ""} className={textareaCls} />
      </Field>
      <Field label="Zona Gratis Jemput" hint="pisahkan dengan koma â€” mis. Jakarta, Bekasi">
        <input name="freePickupZones" defaultValue={values?.freePickupZones?.join(", ") ?? ""} className={inputCls} />
      </Field>
      <Field label="Status">
        <label className="flex items-center gap-2 pt-1 text-sm">
          <input type="checkbox" name="isActive" value="on" defaultChecked={values?.isActive ?? true} className="h-4 w-4" />
          Aktif
        </label>
      </Field>

      {state?.message ? <div className="pt-2"><ErrorBanner message={state.message} /></div> : null}

      <div className="flex gap-2 pt-2">
        <PrimaryButton type="submit" pending={pending}>{isEdit ? "Simpan Perubahan" : "Tambah Offtaker"}</PrimaryButton>
        <Link href="/admin/penjualan/offtaker"><SecondaryButton type="button">Batal</SecondaryButton></Link>
      </div>
    </form>
  );
}

