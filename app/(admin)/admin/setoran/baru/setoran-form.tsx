"use client";

import { useActionState } from "react";
import { createDepositAction, type FormState } from "../actions";
import { DepositItemEditor, type EditorCategory } from "@/components/deposit-item-editor";
import { PrimaryButton, ErrorBanner, Field, inputCls, selectCls } from "@/components/ui";

export type NasabahOption = { id: string; name: string; accountNo: string };

export function SetoranForm({
  nasabahas,
  categories,
}: {
  nasabahas: NasabahOption[];
  categories: EditorCategory[];
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(createDepositAction, undefined);

  return (
    <form action={action} className="max-w-4xl space-y-3">
      <Field label="Nasabah (Penabung)">
        <select name="nasabahId" required className={selectCls} defaultValue="">
          <option value="" disabled>
            — pilih nasabah —
          </option>
          {nasabahas.map((n) => (
            <option key={n.id} value={n.id}>
              {n.name} — {n.accountNo}
            </option>
          ))}
        </select>
      </Field>

      <div>
        <p className="mb-1 text-xs font-medium text-neutral-600">Item Setoran</p>
        <DepositItemEditor categories={categories} />
      </div>

      <Field label="Catatan (opsional)">
        <input name="note" placeholder="mis. setoran rutin mingguan" className={inputCls} />
      </Field>

      {state?.message ? <ErrorBanner message={state.message} /> : null}

      <PrimaryButton type="submit" pending={pending}>
        Simpan Setoran → Struk
      </PrimaryButton>
    </form>
  );
}