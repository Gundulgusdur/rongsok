"use client";

import { Suspense, useState, useActionState } from "react";
import { createDepositAction, type FormState } from "../actions";
import { DepositItemEditor, type EditorCategory } from "@/components/deposit-item-editor";
import { PrimaryButton, ErrorBanner, Field, inputCls, selectCls } from "@/components/ui";
import { TermHint } from "@/components/TermHint";

export type NasabahOption = { id: string; name: string; accountNo: string };
export type PickupOption = { id: string; label: string };

const EditorFallback = () => <div className="h-44 animate-pulse rounded-2xl bg-neutral-100" />;

export function SetoranForm({
  nasabahas,
  categories,
  pickups = [],
}: {
  nasabahas: NasabahOption[];
  categories: EditorCategory[];
  pickups?: PickupOption[];
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(createDepositAction, undefined);
  const [channel, setChannel] = useState<"DROP_OFF" | "PICKUP">("DROP_OFF");

  return (
    <form action={action} className="max-w-4xl space-y-3">
      <Field label="Nasabah (Penabung)">
        <select name="nasabahId" required className={selectCls} defaultValue="">
          <option value="" disabled>
            â€” pilih nasabah â€”
          </option>
          {nasabahas.map((n) => (
            <option key={n.id} value={n.id}>
              {n.name} â€” {n.accountNo}
            </option>
          ))}
        </select>
      </Field>

      <Field label={<TermHint term="channel">Channel Setoran</TermHint>}>
        <select
          value={channel}
          onChange={(e) => setChannel(e.target.value === "PICKUP" ? "PICKUP" : "DROP_OFF")}
          className={selectCls}
        >
          <option value="DROP_OFF">Antar sendiri (DROP_OFF)</option>
          <option value="PICKUP">Dijemput ke rumah (PICKUP)</option>
        </select>
      </Field>

      {channel === "PICKUP" ? (
        <Field label="Permintaan Jemput" hint="tautkan struk ke permintaan jemput yang sesuai">
          <select name="pickupRequestId" defaultValue="" className={selectCls}>
            <option value="">â€” tanpa tautan â€”</option>
            {pickups.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </Field>
      ) : null}

      <div>
        <p className="mb-1 text-xs font-medium text-neutral-600">Item Setoran</p>
        <Suspense fallback={<EditorFallback />}>
          <DepositItemEditor categories={categories} draftKey="bs-setoran-draft" />
        </Suspense>
      </div>

      <Field label="Catatan (opsional)">
        <input name="note" placeholder="mis. setoran rutin mingguan" className={inputCls} />
      </Field>

      {state?.message ? <ErrorBanner message={state.message} /> : null}

      <PrimaryButton type="submit" pending={pending}>
        Simpan Setoran â†’ Struk
      </PrimaryButton>
    </form>
  );
}

