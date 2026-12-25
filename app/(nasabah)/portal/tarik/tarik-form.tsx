"use client";

import { useActionState } from "react";
import { requestWithdrawalAction, type FormState } from "../actions";
import { PrimaryButton, ErrorBanner, Field, inputCls, selectCls } from "@/components/ui";
import { formatIDR } from "@/lib/format";

export function TarikForm({ balance }: { balance: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(requestWithdrawalAction, undefined);

  return (
    <form action={action} className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-4">
      <p className="text-xs text-neutral-500">
        Saldo aktif: <strong className="text-emerald-700">{formatIDR(balance)}</strong>
      </p>

      <Field label="Nominal Penarikan (Rp)">
        <input
          name="amount"
          type="number"
          min={1000}
          step={500}
          required
          placeholder={String(Math.max(1000, Math.floor(balance)))}
          className={inputCls}
        />
      </Field>

      <Field label="Metode">
        <select name="method" defaultValue="CASH" className={selectCls}>
          <option value="CASH">Tunai di lokasi</option>
          <option value="TRANSFER">Transfer bank</option>
        </select>
      </Field>

      <Field label="Catatan (opsional)">
        <input name="note" placeholder="mis. dipakai bayar sekolah" className={inputCls} />
      </Field>

      {state?.message ? <ErrorBanner message={state.message} /> : null}

      <PrimaryButton type="submit" pending={pending}>Ajukan Penarikan</PrimaryButton>
    </form>
  );
}