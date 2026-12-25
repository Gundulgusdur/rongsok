"use client";

import { useActionState } from "react";
import { intakeRawAction, intakeSuppliesAction, type FormState } from "../actions";
import { PrimaryButton, ErrorBanner, Field, inputCls, selectCls } from "@/components/ui";

type CatOption = { id: string; name: string };
type ConsOption = { id: string; name: string; unit: string };

/** Pemasukan bahan ke WH-RAW (pembelian / penjemputan kolektor). */
export function RawIntakeForm({ categories }: { categories: CatOption[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(intakeRawAction, undefined);
  return (
    <form action={action} className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-4">
      <h2 className="text-sm font-semibold">Bahan Baku → WH-RAW</h2>
      <p className="text-xs text-neutral-500">
        Pembelian/sampah kolektor yang belum disortir. Pilih kategori jenisnya (akan disortasi terpisah).
      </p>
      <Field label="Kategori">
        <select name="categoryId" required className={selectCls} defaultValue="">
          <option value="" disabled>— pilih kategori —</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </Field>
      <Field label="Berat (kg)">
        <input name="weightKg" type="number" min={0} step={0.01} required className={inputCls} />
      </Field>
      <Field label="Catatan (opsional)">
        <input name="note" placeholder="mis. pembelian dari kolektor A" className={inputCls} />
      </Field>
      {state?.message ? <ErrorBanner message={state.message} /> : null}
      <PrimaryButton type="submit" pending={pending}>Catat Pemasukan</PrimaryButton>
    </form>
  );
}

/** Pemasukan bahan habis pakai / suku cadang → WH-SUP (+ biaya → pengeluaran). */
export function SuppliesIntakeForm({ consumables }: { consumables: ConsOption[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(intakeSuppliesAction, undefined);
  return (
    <form action={action} className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-4">
      <h2 className="text-sm font-semibold">Bahan Habis Pakai / Suku Cadang → WH-SUP</h2>
      <p className="text-xs text-neutral-500">
        Caustic, Texapon, vanbelt, pisau, karung, solar, dll. Biaya total otomatis tercatat sebagai pengeluaran CONSUMABLE.
      </p>
      <Field label="Barang">
        <select name="consumableId" required className={selectCls} defaultValue="">
          <option value="" disabled>— pilih barang —</option>
          {consumables.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.unit})</option>)}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Jumlah">
          <input name="quantity" type="number" min={0} step={0.01} required className={inputCls} />
        </Field>
        <Field label="Harga Satuan (Rp)" hint="opsional — untuk catatan biaya">
          <input name="unitCost" type="number" min={0} step={1} defaultValue={0} className={inputCls} />
        </Field>
      </div>
      <Field label="Catatan (opsional)">
        <input name="note" className={inputCls} />
      </Field>
      {state?.message ? <ErrorBanner message={state.message} /> : null}
      <PrimaryButton type="submit" pending={pending}>Catat Pemasukan</PrimaryButton>
    </form>
  );
}