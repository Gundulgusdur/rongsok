"use client";

import { useMemo, useState, useActionState } from "react";
import { opnameAction, type FormState } from "../actions";
import { PrimaryButton, ErrorBanner, Field, inputCls, selectCls } from "@/components/ui";

type OpnameItem = {
  id: string;
  warehouseCode: string;
  name: string;
  unit: string;
  balance: number;
};

/** Stock opname per gudang: qty fisik → selisih → penyesuaian (FR-E2). */
export function OpnameForm({ items }: { items: OpnameItem[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(opnameAction, undefined);
  const warehouses = useMemo(
    () => [...new Set(items.map((i) => i.warehouseCode))],
    [items],
  );
  const [warehouseCode, setWarehouseCode] = useState(warehouses[0] ?? "");
  const [physical, setPhysical] = useState<Record<string, string>>({});

  const whItems = items.filter((i) => i.warehouseCode === warehouseCode);

  const submitRows = () =>
    JSON.stringify(
      whItems.map((i) => ({
        itemId: i.id,
        physicalQty: physical[i.id] ?? String(i.balance),
      })),
    );

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="rows" value={submitRows()} />

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Gudang">
          <select
            name="warehouseCode"
            value={warehouseCode}
            onChange={(e) => {
              setWarehouseCode(e.target.value);
              setPhysical({});
            }}
            className={selectCls}
          >
            {warehouses.map((w) => <option key={w} value={w}>{w}</option>)}
          </select>
        </Field>
        <Field label="Catatan opname (opsional)">
          <input name="notes" className={inputCls} />
        </Field>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-neutral-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead>
            <tr>
              <th className="border-b border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-semibold text-neutral-500">Item</th>
              <th className="border-b border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-semibold text-neutral-500">Saldo Sistem</th>
              <th className="border-b border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-semibold text-neutral-500">Qty Fisik</th>
              <th className="border-b border-neutral-200 bg-neutral-50 px-3 py-2 text-xs font-semibold text-neutral-500">Selisih</th>
            </tr>
          </thead>
          <tbody>
            {whItems.map((i) => {
              const val = physical[i.id] ?? "";
              const diff = val === "" ? null : Number(val) - i.balance;
              return (
                <tr key={i.id}>
                  <td className="border-b border-neutral-100 px-3 py-2 font-medium">
                    {i.name} <span className="text-xs text-neutral-400">({i.unit})</span>
                  </td>
                  <td className="border-b border-neutral-100 px-3 py-2">{i.balance}</td>
                  <td className="border-b border-neutral-100 px-3 py-2">
                    <input
                      type="number"
                      min={0}
                      step={0.01}
                      value={val}
                      placeholder={String(i.balance)}
                      onChange={(e) => setPhysical((p) => ({ ...p, [i.id]: e.target.value }))}
                      className="w-28 rounded border border-neutral-300 px-2 py-1 text-sm"
                    />
                  </td>
                  <td className={`border-b border-neutral-100 px-3 py-2 text-xs ${diff !== null && Math.abs(diff) > 0.004 ? (diff > 0 ? "text-emerald-700" : "text-red-600") : "text-neutral-400"}`}>
                    {diff === null ? "—" : (diff > 0 ? "+" : "") + diff.toFixed(2)}
                  </td>
                </tr>
              );
            })}
            {whItems.length === 0 ? (
              <tr><td colSpan={4} className="px-3 py-4 text-center text-sm text-neutral-400">Gudang ini kosong.</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <p className="text-[11px] text-neutral-400">
        Kosong = sama dengan saldo sistem. Selisih ≠ 0 dicatat sebagai penyesuaian ADJUSTMENT + log item opname (otorisasi admin saat ini).
      </p>

      {state?.message ? <ErrorBanner message={state.message} /> : null}
      <PrimaryButton type="submit" pending={pending}>Simpan Opname</PrimaryButton>
    </form>
  );
}