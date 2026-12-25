"use client";

import { useState, useEffect, use } from "react";
import { browser } from "react-dom";
import { formatIDR, formatKg } from "@/lib/format";
import { SecondaryButton, inputCls, selectCls } from "@/components/ui";

export type EditorCategory = {
  id: string;
  name: string;
  buyPricePerKg: string | null;
};

export type EditorRow = {
  categoryId: string;
  weightKg: string;
  discountPct: string;
  conditionNote: string;
};

const emptyRow = (catId: string): EditorRow => ({
  categoryId: catId,
  weightKg: "",
  discountPct: "0",
  conditionNote: "",
});

/**
 * Editor item setoran multi-baris. Merender <input type="hidden" name="payload">
 * berisi JSON { items: [...] } — dipakai form induk (diparse server action).
 *
 * Browser-only (use(browser())) + draft queue di localStorage (NFR offline
 * tolerance): baris yang belum tersimpan pulih saat form dibuka lagi.
 */
export function DepositItemEditor({
  categories,
  defaultRows,
  draftKey,
}: {
  categories: EditorCategory[];
  defaultRows?: EditorRow[];
  draftKey?: string;
}) {
  use(browser());

  const [rows, setRows] = useState<EditorRow[]>(() => {
    if (draftKey) {
      try {
        const raw = window.localStorage.getItem(draftKey);
        if (raw) {
          const parsed = JSON.parse(raw) as unknown;
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed.map((r) => {
              const row = (r ?? {}) as Partial<EditorRow>;
              return {
                categoryId: row.categoryId ? String(row.categoryId) : "",
                weightKg: row.weightKg != null ? String(row.weightKg) : "",
                discountPct: row.discountPct != null ? String(row.discountPct) : "0",
                conditionNote: row.conditionNote ? String(row.conditionNote) : "",
              };
            });
          }
        }
      } catch {
        // draft rusak — pakai default
      }
    }
    return defaultRows && defaultRows.length > 0 ? defaultRows : [emptyRow(categories[0]?.id ?? "")];
  });

  useEffect(() => {
    if (!draftKey) return;
    try {
      window.localStorage.setItem(draftKey, JSON.stringify(rows));
    } catch {
      // storage penuh / private mode — abaikan
    }
  }, [draftKey, rows]);

  const update = (idx: number, patch: Partial<EditorRow>) =>
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  const remove = (idx: number) => setRows((prev) => prev.filter((_, i) => i !== idx));
  const add = () => setRows((prev) => [...prev, emptyRow(categories[0]?.id ?? "")]);

  const priceOf = (catId: string) =>
    Number(categories.find((c) => c.id === catId)?.buyPricePerKg ?? 0);

  const totals = rows.reduce(
    (acc, r) => {
      const w = Number(r.weightKg) || 0;
      const d = Math.min(100, Math.max(0, Number(r.discountPct) || 0));
      acc.weight += w;
      acc.amount += w * priceOf(r.categoryId) * (1 - d / 100);
      return acc;
    },
    { weight: 0, amount: 0 },
  );

  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-3">
      <input
        type="hidden"
        name="payload"
        value={JSON.stringify({ items: rows })}
      />

      <div className="mb-2 grid grid-cols-[1fr_90px_80px_1fr_32px] gap-2 text-[11px] font-semibold text-neutral-500">
        <span>Kategori (jenis & warna)</span>
        <span>Berat (kg)</span>
        <span>Potongan %</span>
        <span>Catatan kondisi</span>
        <span />
      </div>

      <div className="space-y-2">
        {rows.map((r, idx) => (
          <div key={idx} className="grid grid-cols-[1fr_90px_80px_1fr_32px] items-center gap-2">
            <select
              value={r.categoryId}
              onChange={(e) => update(idx, { categoryId: e.target.value })}
              className={selectCls}
            >
              {categories.length === 0 ? <option value="">(kategori kosong)</option> : null}
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.buyPricePerKg ? formatIDR(Number(c.buyPricePerKg)) : "Rp 0"}/kg
                </option>
              ))}
            </select>
            <input
              type="number"
              min={0}
              step={0.01}
              value={r.weightKg}
              onChange={(e) => update(idx, { weightKg: e.target.value })}
              placeholder="0,00"
              className={inputCls}
            />
            <input
              type="number"
              min={0}
              max={100}
              step={1}
              value={r.discountPct}
              onChange={(e) => update(idx, { discountPct: e.target.value })}
              className={inputCls}
            />
            <input
              value={r.conditionNote}
              onChange={(e) => update(idx, { conditionNote: e.target.value })}
              placeholder="mis. masih ada label"
              className={inputCls}
            />
            <button
              type="button"
              onClick={() => remove(idx)}
              disabled={rows.length === 1}
              className="h-8 w-8 rounded-lg text-neutral-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-30"
              title="Hapus baris"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <SecondaryButton type="button" onClick={add}>
          + Tambah Item
        </SecondaryButton>
        <p className="text-sm">
          Total: <strong>{formatKg(totals.weight)}</strong> ·{" "}
          <strong className="text-emerald-700">{formatIDR(totals.amount)}</strong>
        </p>
      </div>
    </div>
  );
}