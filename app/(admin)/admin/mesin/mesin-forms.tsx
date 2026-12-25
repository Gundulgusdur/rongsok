"use client";

import { useActionState } from "react";
import { addMaintenanceLogAction, saveChecklistItemAction, type FormState } from "./actions";
import { PrimaryButton, ErrorBanner, Field, inputCls, selectCls, textareaCls } from "@/components/ui";

type MachineOption = { id: string; modelName: string };

/** Catat perawatan/servis/garansi (FR-G3). */
export function MaintenanceLogForm({ machines }: { machines: MachineOption[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addMaintenanceLogAction, undefined);
  return (
    <form action={action} className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-4">
      <h2 className="text-sm font-semibold">Catat Perawatan</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Mesin">
          <select name="machineId" required defaultValue="" className={selectCls}>
            <option value="" disabled>— pilih mesin —</option>
            {machines.map((m) => <option key={m.id} value={m.id}>{m.modelName}</option>)}
          </select>
        </Field>
        <Field label="Jenis">
          <select name="type" defaultValue="PREVENTIVE" className={selectCls}>
            <option value="PREVENTIVE">Preventif (jadwal)</option>
            <option value="REPAIR">Perbaikan</option>
            <option value="SHARPENING">Asah / ganti pisau</option>
            <option value="SPAREPART">Pembelian sparepart</option>
          </select>
        </Field>
      </div>
      <Field label="Tanggal">
        <input name="logDate" type="date" className={inputCls} />
      </Field>
      <Field label="Deskripsi">
        <textarea name="description" rows={2} required className={textareaCls} placeholder="mis. pengasahan pisau + ganti vanbelt" />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Biaya (Rp)" hint="→ tercatat sebagai pengeluaran SPAREPART/OTHER">
          <input name="cost" type="number" min={0} step={1000} className={inputCls} />
        </Field>
        <Field label="Tiket Servis Vendor">
          <input name="vendorTicket" className={inputCls} placeholder="no. tiket ke vendor/offtaker" />
        </Field>
      </div>
      <Field label="Sparepart Dipakai">
        <input name="sparepartUsed" className={inputCls} placeholder="mis. vanbelt B-72, pisau 2 pcs" />
      </Field>
      {state?.message ? <ErrorBanner message={state.message} /> : null}
      <PrimaryButton type="submit" pending={pending}>Simpan Log</PrimaryButton>
    </form>
  );
}

/** Item checklist onboarding (FR-G2): due date, selesai, catatan. */
export function ChecklistItemForm({
  id,
  dueDate,
  isDone,
  notes,
  overdue,
}: {
  id: string;
  dueDate?: string;
  isDone: boolean;
  notes?: string | null;
  overdue: boolean;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveChecklistItemAction, undefined);
  return (
    <form
      action={action}
      className={`flex flex-wrap items-center gap-2 rounded-xl border p-2 ${
        overdue && !isDone ? "border-red-300 bg-red-50" : "border-neutral-200 bg-white"
      }`}
    >
      <input type="hidden" name="id" value={id} />
      <label className="flex items-center gap-1.5 text-sm">
        <input type="checkbox" name="isDone" defaultChecked={isDone} className="h-4 w-4" />
        Selesai
      </label>
      <input
        type="date"
        name="dueDate"
        defaultValue={dueDate ?? ""}
        className="rounded-lg border border-neutral-300 px-2 py-1 text-xs"
        aria-label="Tenggat"
      />
      <input
        name="notes"
        defaultValue={notes ?? ""}
        placeholder="catatan…"
        className="min-w-0 flex-1 rounded-lg border border-neutral-300 px-2 py-1 text-xs"
      />
      <PrimaryButton type="submit" pending={pending} className="!px-2.5 !py-1 !text-[11px]">Simpan</PrimaryButton>
      {state?.message ? <ErrorBanner message={state.message} /> : null}
    </form>
  );
}