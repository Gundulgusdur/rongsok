"use client";

import { useActionState } from "react";
import {
  processWithdrawalAction,
  completeWithdrawalAction,
  rejectWithdrawalAction,
  type FormState,
} from "./actions";
import { PrimaryButton, SecondaryButton, DangerButton, ErrorBanner } from "@/components/ui";

/** Aksi per baris penarikan: Proses / Selesaikan (dengan bukti) / Tolak (dengan alasan). */
export function RowActions({ id, mode }: { id: string; mode: "diajukan" | "diproses" }) {
  const [procState, procAction, procPending] = useActionState<FormState, FormData>(
    processWithdrawalAction,
    undefined,
  );
  const [doneState, doneAction, donePending] = useActionState<FormState, FormData>(
    completeWithdrawalAction,
    undefined,
  );
  const [rejState, rejAction, rejPending] = useActionState<FormState, FormData>(
    rejectWithdrawalAction,
    undefined,
  );

  if (mode === "diajukan") {
    return (
      <div className="space-y-1">
        <form action={procAction}>
          <input type="hidden" name="id" value={id} />
          <SecondaryButton type="submit" disabled={procPending} className="!px-2.5 !py-1.5">Proses</SecondaryButton>
        </form>
        {procState?.message ? <ErrorBanner message={procState.message} /> : null}
      </div>
    );
  }

  // mode "diproses": Selesaikan (unggah bukti opsional) atau Tolak
  return (
    <div className="space-y-1">
      <form action={doneAction} className="flex items-center gap-1.5">
        <input type="hidden" name="id" value={id} />
        <input
          type="file"
          name="proof"
          accept="image/*,.pdf"
          className="w-44 text-[11px] file:mr-1 file:rounded file:border-0 file:bg-neutral-100 file:px-2 file:py-1 file:text-[11px]"
          title="Bukti transfer/kwitansi (opsional)"
        />
        <PrimaryButton type="submit" pending={donePending} className="!px-2.5 !py-1.5 !text-xs">
          Selesaikan
        </PrimaryButton>
      </form>
      <form action={rejAction} className="flex items-center gap-1.5">
        <input type="hidden" name="id" value={id} />
        <input
          name="rejectNote"
          placeholder="Alasan tolakâ€¦"
          className="w-44 rounded border border-neutral-300 px-2 py-1 text-[11px]"
        />
        <DangerButton type="submit" pending={rejPending}>Tolak</DangerButton>
      </form>
      {(doneState?.message ?? rejState?.message) ? (
        <ErrorBanner message={doneState?.message ?? rejState?.message} />
      ) : null}
    </div>
  );
}

