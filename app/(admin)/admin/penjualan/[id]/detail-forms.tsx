"use client";

import { useActionState } from "react";
import {
  reconcileAction,
  createInvoiceAction,
  paymentAction,
  type FormState,
} from "../actions";
import { PrimaryButton, ErrorBanner, Field, inputCls, selectCls, textareaCls } from "@/components/ui";
import { formatIDR } from "@/lib/format";

/** Rekonsiliasi timbangan & QC offtaker (FR-F4). */
export function ReconcileForm({ shipmentId, sentWeightKg }: { shipmentId: string; sentWeightKg: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(reconcileAction, undefined);
  return (
    <form action={action} className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-4">
      <input type="hidden" name="shipmentId" value={shipmentId} />
      <h2 className="text-sm font-semibold">Rekonsiliasi Timbangan Offtaker</h2>
      <p className="text-xs text-neutral-500">Berat kirim: {sentWeightKg.toFixed(2)} kg</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Berat Terima (kg)">
          <input name="receivedWeightKg" type="number" min={0} step={0.01} required className={inputCls} />
        </Field>
        <Field label="Potongan QC / Kelembaban (kg)">
          <input name="qcDeduction" type="number" min={0} step={0.01} defaultValue={0} className={inputCls} />
        </Field>
      </div>
      <Field label="Status">
        <select name="status" defaultValue="RECONCILED" className={selectCls}>
          <option value="RECEIVED">RECEIVED (baru ditimbang)</option>
          <option value="RECONCILED">RECONCILED (sesuai — siap faktur)</option>
        </select>
      </Field>
      <Field label="Catatan (opsional)">
        <textarea name="notes" rows={2} className={textareaCls} />
      </Field>
      {state?.message ? <ErrorBanner message={state.message} /> : null}
      <PrimaryButton type="submit" pending={pending}>Simpan Rekonsiliasi</PrimaryButton>
    </form>
  );
}

/** Terbitkan faktur final. */
export function IssueInvoiceForm({ shipmentId }: { shipmentId: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createInvoiceAction, undefined);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="shipmentId" value={shipmentId} />
      {state?.message ? <ErrorBanner message={state.message} /> : null}
      <PrimaryButton type="submit" pending={pending}>Terbitkan Faktur</PrimaryButton>
    </form>
  );
}

/** Pembayaran faktur. */
export function PaymentForm({ invoiceId, shipmentId, remaining }: { invoiceId: string; shipmentId: string; remaining: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(paymentAction, undefined);
  return (
    <form action={action} className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-4">
      <input type="hidden" name="invoiceId" value={invoiceId} />
      <input type="hidden" name="shipmentId" value={shipmentId} />
      <h2 className="text-sm font-semibold">Catat Pembayaran</h2>
      <p className="text-xs text-neutral-500">Sisa tagihan: {formatIDR(remaining)}</p>
      <Field label="Nominal (Rp)">
        <input name="amount" type="number" min={0} step={1000} required className={inputCls} />
      </Field>
      <Field label="Metode">
        <select name="method" defaultValue="TRANSFER" className={selectCls}>
          <option value="TRANSFER">Transfer bank</option>
          <option value="CASH">Tunai</option>
        </select>
      </Field>
      <Field label="Catatan (opsional)">
        <input name="notes" className={inputCls} />
      </Field>
      {state?.message ? <ErrorBanner message={state.message} /> : null}
      <PrimaryButton type="submit" pending={pending}>Catat Pembayaran</PrimaryButton>
    </form>
  );
}