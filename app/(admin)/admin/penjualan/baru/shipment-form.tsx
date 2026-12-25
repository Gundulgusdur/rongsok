"use client";

import { useState, useActionState } from "react";
import { createShipmentAction, type FormState } from "../actions";
import { PrimaryButton, SecondaryButton, ErrorBanner, Field, inputCls, selectCls } from "@/components/ui";
import Link from "next/link";

type OfftakerOption = { id: string; name: string; capacityKg: number | null; freeZones: string[] };
type LotOption = { id: string; label: string; balanceKg: number };

type LotRow = { inventoryItemId: string; bags: string; netWeightKg: string };
const newRow = (): LotRow => ({ inventoryItemId: "", bags: "", netWeightKg: "" });

/** Surat jalan: muatan lot WH-FG + validasi kapasitas + kalkulator ekspedisi. */
export function ShipmentForm({ offtakers, lots }: { offtakers: OfftakerOption[]; lots: LotOption[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createShipmentAction, undefined);
  const [rows, setRows] = useState<LotRow[]>([newRow()]);
  const [offtakerId, setOfftakerId] = useState(offtakers[0]?.id ?? "");

  const update = (idx: number, patch: Partial<LotRow>) =>
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));

  const totalWeight = rows.reduce((s, r) => s + (Number(r.netWeightKg) || 0), 0);
  const offtaker = offtakers.find((o) => o.id === offtakerId);
  const capacity = offtaker?.capacityKg ?? null;
  const overCapacity = capacity !== null && totalWeight > capacity;

  return (
    <form action={action} className="max-w-3xl space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Offtaker">
          <select
            name="offtakerId"
            required
            value={offtakerId}
            onChange={(e) => setOfftakerId(e.target.value)}
            className={selectCls}
          >
            <option value="" disabled>— pilih offtaker —</option>
            {offtakers.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}{o.capacityKg ? ` (kapasitas ${o.capacityKg} kg)` : ""}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Tanggal Kirim">
          <input name="sentDate" type="date" className={inputCls} />
        </Field>
      </div>

      <div>
        <p className="mb-1 text-xs font-medium text-neutral-600">Muatan (lot barang jadi WH-FG)</p>
        <div className="space-y-2">
          {rows.map((r, idx) => {
            return (
              <div key={idx} className="grid grid-cols-[1fr_90px_110px_32px] items-center gap-2">
                <select
                  value={r.inventoryItemId}
                  onChange={(e) => update(idx, { inventoryItemId: e.target.value })}
                  className={selectCls}
                  required
                >
                  <option value="">— pilih lot —</option>
                  {lots.map((l) => (
                    <option key={l.id} value={l.id} disabled={l.balanceKg <= 0}>
                      {l.label} — saldo {l.balanceKg.toFixed(2)} kg{l.balanceKg <= 0 ? " (kosong)" : ""}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  value={r.bags}
                  onChange={(e) => update(idx, { bags: e.target.value })}
                  placeholder="karung"
                  className={inputCls}
                />
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={r.netWeightKg}
                  onChange={(e) => update(idx, { netWeightKg: e.target.value })}
                  placeholder="berat kg"
                  required
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => setRows((prev) => prev.filter((_, i) => i !== idx))}
                  disabled={rows.length === 1}
                  className="h-8 w-8 rounded-lg text-neutral-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
                >
                  ✕
                </button>
              </div>
            );
          })}
        </div>
        <input type="hidden" name="items" value={JSON.stringify(rows.filter((r) => r.inventoryItemId && r.netWeightKg))} />
        <button
          type="button"
          onClick={() => setRows((prev) => [...prev, newRow()])}
          className="mt-2 rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-600 hover:bg-white"
        >
          + Tambah Muatan
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Biaya Ekspedisi Total (Rp)" hint="dibagi per kg otomatis; 0 bila gratis jemput">
          <input name="freightCost" type="number" min={0} step={1000} defaultValue={0} className={inputCls} />
        </Field>
        <Field label="Zona Gratis Jemput">
          <label className="flex items-center gap-2 pt-2 text-sm">
            <input type="checkbox" name="freePickup" className="h-4 w-4" />
            Gratis jemput (biaya ekspedisi Rp0/kg)
          </label>
        </Field>
      </div>

      <Field label="Catatan (opsional)">
        <input name="notes" className={inputCls} />
      </Field>

      <div className="rounded-2xl border border-neutral-200 bg-white p-3 text-sm">
        <p>
          Total muatan: <strong>{totalWeight.toFixed(2)} kg</strong>
          {capacity ? (
            overCapacity ? (
              <span className="ml-2 text-red-600">melebihi kapasitas armada {capacity} kg!</span>
            ) : (
              <span className="ml-2 text-emerald-700">(kapasitas {capacity} kg ✓)</span>
            )
          ) : null}
        </p>
        {offtaker?.freeZones?.length ? (
          <p className="mt-1 text-xs text-neutral-500">Zona gratis jemput {offtaker.name}: {offtaker.freeZones.join(", ")}</p>
        ) : null}
      </div>

      {state?.message ? <ErrorBanner message={state.message} /> : null}

      <div className="flex gap-2">
        <PrimaryButton type="submit" pending={pending}>Buat Surat Jalan</PrimaryButton>
        <Link href="/admin/penjualan"><SecondaryButton type="button">Batal</SecondaryButton></Link>
      </div>
    </form>
  );
}