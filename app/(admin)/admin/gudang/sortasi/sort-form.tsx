"use client";

import { useActionState } from "react";
import { sortAction, type FormState } from "../actions";
import { PrimaryButton, ErrorBanner, Field, inputCls, selectCls } from "@/components/ui";
import { formatKg } from "@/lib/format";

type RawOption = { id: string; name: string; balanceKg: number };

/** Sortasi WH-RAW → WH-SORT dengan pencatatan residu (FR-E1 langkah 2). */
export function SortForm({ rawItems }: { rawItems: RawOption[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(sortAction, undefined);

  return (
    <form action={action} className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-4">
      <Field label="Bahan Baku (WH-RAW)">
        <select name="rawItemId" required className={selectCls} defaultValue="">
          <option value="" disabled>— pilih bahan —</option>
          {rawItems.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} — saldo {formatKg(r.balanceKg)}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Hasil Terpilah (kg)" hint="masuk WH-SORT per kategori">
          <input name="sortedWeightKg" type="number" min={0} step={0.01} required className={inputCls} />
        </Field>
        <Field label="Residu / Non-Plastik (kg)" hint="tutup, label, kotoran, air — keluar dari stok">
          <input name="residueWeightKg" type="number" min={0} step={0.01} defaultValue={0} className={inputCls} />
        </Field>
      </div>
      <Field label="Catatan (opsional)">
        <input name="note" className={inputCls} />
      </Field>
      {state?.message ? <ErrorBanner message={state.message} /> : null}
      <PrimaryButton type="submit" pending={pending}>Catat Sortasi</PrimaryButton>
    </form>
  );
}