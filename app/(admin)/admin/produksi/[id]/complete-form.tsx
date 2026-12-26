"use client";

import { useState, useActionState } from "react";
import { completeBatchAction, type FormState } from "../actions";
import { PrimaryButton, ErrorBanner, Field, inputCls, selectCls } from "@/components/ui";

type ConsOption = { id: string; name: string; unit: string };

type ConsumableRow = {
  kind: "CHEMICAL" | "ENERGY" | "WATER";
  itemId: string;
  label: string;
  quantity: string;
  unit: string;
  cost: string;
};

const defaultUnit: Record<ConsumableRow["kind"], string> = {
  CHEMICAL: "kg",
  ENERGY: "kWh",
  WATER: "L",
};

const newRow = (): ConsumableRow => ({ kind: "CHEMICAL", itemId: "", label: "", quantity: "", unit: "kg", cost: "0" });

/** Penyelesaian batch: output/residu/rendemen + consumables per batch (FR-D2/D3). */
export function CompleteBatchForm({
  batchId,
  inputWeightKg,
  consumables,
}: {
  batchId: string;
  inputWeightKg: number;
  consumables: ConsOption[];
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(completeBatchAction, undefined);
  const [rows, setRows] = useState<ConsumableRow[]>([]);

  const update = (idx: number, patch: Partial<ConsumableRow>) =>
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));

  return (
    <form action={action} className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
      <input type="hidden" name="batchId" value={batchId} />
      <h2 className="text-sm font-semibold text-amber-900">Selesaikan Batch</h2>
      <p className="text-xs text-amber-700">
        Bahan masuk: {inputWeightKg.toFixed(2)} kg. Rendemen dihitung otomatis = output ÷ input × 100%.
      </p>

      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Selesai Pada">
          <input name="endedAt" type="datetime-local" required className={inputCls} />
        </Field>
        <Field label="Berat Cacahan Bersih Kering (kg)">
          <input name="outputWeightKg" type="number" min={0} step={0.01} required className={inputCls} />
        </Field>
        <Field label="Residu (kg)" hint="tutup/label/kotoran/air">
          <input name="residueWeightKg" type="number" min={0} step={0.01} defaultValue={0} className={inputCls} />
        </Field>
      </div>

      <div>
        <p className="mb-1 text-xs font-medium text-neutral-600">
          Konsumsi Bahan &amp; Energi (Caustic, Texapon, listrik/solar, air)
        </p>
        <div className="space-y-2">
          {rows.map((r, idx) => {
            return (
              <div key={idx} className="grid grid-cols-[105px_1fr_1fr_70px_64px_88px_32px] items-center gap-2">
                <select
                  value={r.kind}
                  onChange={(e) => {
                    const kind = e.target.value as ConsumableRow["kind"];
                    update(idx, { kind, unit: defaultUnit[kind] });
                  }}
                  className={selectCls}
                >
                  <option value="CHEMICAL">Kimia</option>
                  <option value="ENERGY">Energi</option>
                  <option value="WATER">Air</option>
                </select>
                <select
                  value={r.itemId}
                  onChange={(e) => {
                    const c = consumables.find((x) => x.id === e.target.value);
                    update(idx, { itemId: e.target.value, unit: c ? c.unit : r.unit });
                  }}
                  className={selectCls}
                >
                  <option value="">— barang —</option>
                  {consumables.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
                <input
                  value={r.label}
                  onChange={(e) => update(idx, { label: e.target.value })}
                  placeholder="label bebas (mis. solar)"
                  className={inputCls}
                />
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={r.quantity}
                  onChange={(e) => update(idx, { quantity: e.target.value })}
                  placeholder="qty"
                  required
                  className={inputCls}
                />
                <input
                  value={r.unit}
                  onChange={(e) => update(idx, { unit: e.target.value })}
                  placeholder="unit"
                  required
                  className={inputCls}
                />
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={r.cost}
                  onChange={(e) => update(idx, { cost: e.target.value })}
                  placeholder="Rp/unit"
                  title="Biaya per satuan (opsional → tercatat sebagai pengeluaran)"
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => setRows((prev) => prev.filter((_, i) => i !== idx))}
                  className="h-8 w-8 rounded-lg text-neutral-400 hover:bg-red-50 hover:text-red-600"
                >
                  ✕
                </button>
              </div>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => setRows((prev) => [...prev, newRow()])}
          className="mt-2 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-600 hover:bg-surface"
        >
          + Tambah Baris Konsumsi
        </button>
        <input
          type="hidden"
          name="consumables"
          value={JSON.stringify(rows.filter((r) => r.quantity))}
        />
      </div>

      {state?.message ? <ErrorBanner message={state.message} /> : null}
      <PrimaryButton type="submit" pending={pending}>Selesaikan Batch</PrimaryButton>
    </form>
  );
}