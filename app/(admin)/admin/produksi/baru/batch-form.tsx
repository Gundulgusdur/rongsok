"use client";

import { useActionState } from "react";
import { createBatchAction, type FormState } from "../actions";
import { PrimaryButton, SecondaryButton, ErrorBanner, Field, inputCls, selectCls } from "@/components/ui";
import Link from "next/link";

type CatOption = { id: string; name: string; stockKg: number };
type MachineOption = { id: string; modelName: string; capacity: string; powerType: string };

export function BatchForm({ categories, machines }: { categories: CatOption[]; machines: MachineOption[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createBatchAction, undefined);

  return (
    <form action={action} className="max-w-2xl space-y-3">
      <Field label="Kategori Sumber (WH-SORT)" hint="No-mix rule: satu batch = satu jenis & satu warna">
        <select name="sourceCategoryId" required className={selectCls} defaultValue="">
          <option value="" disabled>â€” pilih kategori terpilah â€”</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id} disabled={c.stockKg <= 0}>
              {c.name} â€” stok {c.stockKg.toFixed(2)} kg{c.stockKg <= 0 ? " (kosong)" : ""}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Mesin (opsional)">
        <select name="machineId" className={selectCls} defaultValue="">
          <option value="">â€” tanpa mesin â€”</option>
          {machines.map((m) => (
            <option key={m.id} value={m.id}>{m.modelName} ({m.capacity} kg/8 jam â€” {m.powerType})</option>
          ))}
        </select>
      </Field>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Operator">
          <input name="operatorName" required className={inputCls} placeholder="nama operator" />
        </Field>
        <Field label="Shift" hint="standar referensi 08:00â€“17:00">
          <input name="shift" defaultValue="08:00â€“17:00" className={inputCls} />
        </Field>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Mulai">
          <input name="startedAt" type="datetime-local" required className={inputCls} />
        </Field>
        <Field label="Berat Bahan Baku Masuk (kg)">
          <input name="inputWeightKg" type="number" min={0} step={0.01} required className={inputCls} />
        </Field>
      </div>

      <Field label="Catatan (opsional)">
        <input name="notes" className={inputCls} />
      </Field>

      {state?.message ? <ErrorBanner message={state.message} /> : null}

      <div className="flex gap-2">
        <PrimaryButton type="submit" pending={pending}>Mulai Batch</PrimaryButton>
        <Link href="/admin/produksi"><SecondaryButton type="button">Batal</SecondaryButton></Link>
      </div>
    </form>
  );
}

