"use client";

import { Suspense, useActionState } from "react";
import { reverseDepositAction, type FormState } from "../actions";
import { DepositItemEditor, type EditorCategory, type EditorRow } from "@/components/deposit-item-editor";
import { PrimaryButton, ErrorBanner, Field, inputCls } from "@/components/ui";

const EditorFallback = () => <div className="h-44 animate-pulse rounded-2xl bg-neutral-100" />;

export function KoreksiForm({
  transactionId,
  categories,
  defaultRows,
}: {
  transactionId: string;
  categories: EditorCategory[];
  defaultRows: EditorRow[];
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(reverseDepositAction, undefined);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="transactionId" value={transactionId} />

      <Field label="Alasan Koreksi (wajib)" hint="tercatat di audit log & jurnal pembalik">
        <input name="reason" required placeholder="mis. salah input berat 45 → 4,5 kg" className={inputCls} />
      </Field>

      <div>
        <p className="mb-1 text-xs font-medium text-neutral-600">Item yang benar</p>
        <Suspense fallback={<EditorFallback />}>
          <DepositItemEditor
            categories={categories}
            defaultRows={defaultRows}
            draftKey={`bs-koreksi-draft-${transactionId}`}
          />
        </Suspense>
      </div>

      <Field label="Catatan (opsional)">
        <input name="note" className={inputCls} />
      </Field>

      {state?.message ? <ErrorBanner message={state.message} /> : null}

      <PrimaryButton type="submit" pending={pending}>
        Simpan Koreksi (Reversal)
      </PrimaryButton>
    </form>
  );
}