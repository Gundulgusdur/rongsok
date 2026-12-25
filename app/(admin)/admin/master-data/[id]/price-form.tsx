"use client";

import { useActionState } from "react";
import { savePrice, type FormState } from "../actions";
import { PrimaryButton, ErrorBanner, Field, inputCls } from "@/components/ui";

export function PriceForm({
  categoryId,
  currentBuy,
  currentSell,
}: {
  categoryId: string;
  currentBuy?: string;
  currentSell?: string;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(savePrice, undefined);

  return (
    <form action={action}>
      <input type="hidden" name="categoryId" value={categoryId} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Harga Beli / kg (Rp)" hint="harga ke nasabah">
          <input
            name="buyPricePerKg"
            type="number"
            min={0}
            step="0.01"
            required
            defaultValue={currentBuy ?? ""}
            placeholder="3500"
            className={inputCls}
          />
        </Field>
        <Field label="Harga Jual / kg (Rp)" hint="harga ke offtaker (flakes)">
          <input
            name="sellPricePerKg"
            type="number"
            min={0}
            step="0.01"
            required
            defaultValue={currentSell ?? ""}
            placeholder="5500"
            className={inputCls}
          />
        </Field>
      </div>
      <Field label="Berlaku Mulai" hint="kosongkan = sekarang; histori lama tetap tersimpan">
        <input name="effectiveFrom" type="date" className={inputCls} />
      </Field>
      <Field label="Catatan">
        <input name="note" placeholder="mis. menyesuaikan kualitas pasar" className={inputCls} />
      </Field>
      {state?.message ? <div className="mb-3"><ErrorBanner message={state.message} /></div> : null}
      <PrimaryButton type="submit" pending={pending}>Simpan Harga Baru</PrimaryButton>
    </form>
  );
}