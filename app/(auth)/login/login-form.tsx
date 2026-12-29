"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";
import { Magnetic } from "@/components/motion/Magnetic";

export function LoginForm({
  callbackUrl,
  initialError,
}: {
  callbackUrl?: string;
  initialError?: string;
}) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, undefined);
  // Pesan dari server action lebih dulu; fallback ke ?error= dari Auth.js.
  const message = state?.message ?? initialError;

  return (
    <form action={action} className="nb-card p-5 shadow-sm">
      {callbackUrl ? (
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
      ) : null}

      <label className="mb-1 block text-sm font-medium" htmlFor="identifier">
        Nomor WhatsApp / Email
      </label>
      <input
        id="identifier"
        name="identifier"
        required
        autoComplete="username"
        placeholder="08123456789"
        className="mb-4 w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-base outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
      />

      <label className="mb-1 block text-sm font-medium" htmlFor="password">
        Kata Sandi
      </label>
      <input
        id="password"
        name="password"
        type="password"
        required
        autoComplete="current-password"
        placeholder="â€¢â€¢â€¢â€¢â€¢â€¢â€¢â€¢"
        className="mb-4 w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-base outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
      />

      {message ? (
        <p className="mb-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {message}
        </p>
      ) : null}

      <Magnetic className="w-full">
        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-xl border-2 border-ink bg-blue-600 px-4 py-3 text-base font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0.5 active:shadow-sm disabled:opacity-60"
        >
          {pending ? "Memprosesâ€¦" : "Masuk"}
        </button>
      </Magnetic>
    </form>
  );
}

