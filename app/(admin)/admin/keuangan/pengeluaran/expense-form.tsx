"use client";

import { useActionState } from "react";
import { addExpenseAction, type FormState } from "../actions";
import { PrimaryButton, ErrorBanner, Field, inputCls, selectCls, textareaCls } from "@/components/ui";

export function ExpenseForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(addExpenseAction, undefined);
  return (
    <form action={action} className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-4">
      <h2 className="text-sm font-semibold">Catat Pengeluaran</h2>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Jenis">
          <select name="expenseType" className={selectCls} defaultValue="CONSUMABLE">
            <option value="CONSUMABLE">Consumable (Caustic, Texapon, karung…)</option>
            <option value="ENERGY">Energi (listrik/solar)</option>
            <option value="LABOR">Tenaga Kerja</option>
            <option value="FREIGHT">Ekspedisi</option>
            <option value="SPAREPART">Sparepart Mesin</option>
            <option value="OTHER">Lain-lain</option>
          </select>
        </Field>
        <Field label="Nominal (Rp)">
          <input name="amount" type="number" min={0} step={1000} required className={inputCls} />
        </Field>
      </div>
      <Field label="Tanggal">
        <input name="date" type="date" className={inputCls} />
      </Field>
      <Field label="Catatan">
        <textarea name="notes" rows={2} className={textareaCls} />
      </Field>
      {state?.message ? <ErrorBanner message={state.message} /> : null}
      <PrimaryButton type="submit" pending={pending}>Simpan Pengeluaran</PrimaryButton>
    </form>
  );
}