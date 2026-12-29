"use client";

import { useActionState } from "react";
import { schedulePickupAction, completePickupAction, type FormState } from "./actions";
import { PrimaryButton, ErrorBanner } from "@/components/ui";

export function ScheduleForm({ id, defaultDate }: { id: string; defaultDate?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(schedulePickupAction, undefined);
  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <input
        type="date"
        name="scheduledDate"
        required
        defaultValue={defaultDate}
        className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm"
      />
      <PrimaryButton type="submit" pending={pending} className="!px-2.5 !py-1.5 !text-xs">
        Jadwalkan
      </PrimaryButton>
      {state?.message ? <ErrorBanner message={state.message} /> : null}
    </form>
  );
}

export function CompleteForm({ id }: { id: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(completePickupAction, undefined);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={id} />
      <PrimaryButton type="submit" pending={pending} className="!px-2.5 !py-1.5 !text-xs">
        Tandai Selesai
      </PrimaryButton>
      {state?.message ? <ErrorBanner message={state.message} /> : null}
    </form>
  );
}

