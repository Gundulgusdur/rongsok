"use client";

import { useActionState } from "react";
import { requestPickupAction, type FormState } from "../actions";
import { PrimaryButton, ErrorBanner, Field, inputCls, textareaCls } from "@/components/ui";

export function PickupForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(requestPickupAction, undefined);
  return (
    <form action={action} className="space-y-3 rounded-2xl border border-neutral-200 bg-white p-4">
      <h2 className="text-sm font-semibold">Ajukan Penjemputan</h2>
      <p className="text-xs text-neutral-500">
        Sampahmu terlalu banyak? Admin akan menjemput ke alamatmu.
      </p>
      <Field label="Estimasi Berat (kg)">
        <input name="estimatedWeightKg" type="number" min={0} step={0.1} required className={inputCls} placeholder="mis. 25" />
      </Field>
      <Field label="Alamat Penjemputan">
        <textarea name="pickupAddress" rows={2} required className={textareaCls} />
      </Field>
      <Field label="Catatan (opsional)">
        <input name="note" placeholder="patokan / waktu yang nyaman" className={inputCls} />
      </Field>
      {state?.message ? <ErrorBanner message={state.message} /> : null}
      <PrimaryButton type="submit" pending={pending}>Ajukan Penjemputan</PrimaryButton>
    </form>
  );
}