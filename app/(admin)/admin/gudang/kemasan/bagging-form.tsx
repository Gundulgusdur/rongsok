"use client";

import { useActionState } from "react";
import { baggingAction, type FormState } from "../actions";
import { PrimaryButton, ErrorBanner, Field, inputCls, selectCls } from "@/components/ui";

type BulkOption = { id: string; label: string; balanceKg: number };

export function BaggingForm({ bulks }: { bulks: BulkOption[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(baggingAction, undefined);
  return (
    <form action={action} className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-4">
      <h2 className="text-sm font-semibold">Kemas Cacahan → Lot Karung</h2>
      <p className="text-xs text-neutral-500">
        Pindahkan stok curahan WH-FG menjadi karung per lot (label kode karung berwarna, FR risiko-3). Jenis &amp; warna tidak boleh campur.
      </p>
      <Field label="Stok Curahan (WH-FG)">
        <select name="bulkItemId" required defaultValue="" className={selectCls}>
          <option value="" disabled>— pilih curahan —</option>
          {bulks.map((b) => (
            <option key={b.id} value={b.id} disabled={b.balanceKg <= 0}>
              {b.label} — {b.balanceKg.toFixed(2)} kg{b.balanceKg <= 0 ? " (kosong)" : ""}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Nomor Lot">
          <input name="lotNo" required className={inputCls} placeholder="mis. PETB-20261225-A" />
        </Field>
        <Field label="Jumlah (kg)">
          <input name="quantity" type="number" min={0} step={0.01} required className={inputCls} />
        </Field>
      </div>
      <Field label="Catatan (opsional)">
        <input name="note" className={inputCls} />
      </Field>
      {state?.message ? <ErrorBanner message={state.message} /> : null}
      <PrimaryButton type="submit" pending={pending}>Kemas Lot</PrimaryButton>
    </form>
  );
}