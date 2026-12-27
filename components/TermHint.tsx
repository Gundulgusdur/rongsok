"use client";

import { useState, type ReactNode } from "react";
import { GLOSSARY } from "@/lib/glossary";
import { NavIcon } from "@/components/shell/nav-icons";

/**
 * Istilah + ikon ⓘ yang membuka gelembung penjelasan awam (tap-friendly).
 * Sumber teks: lib/glossary.ts.
 */
export function TermHint({ term, children }: { term: string; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const entry = GLOSSARY[term];
  if (!entry) return <>{children ?? term}</>;

  return (
    <span className="relative inline-flex items-center gap-1">
      <span className="normal-case">{children ?? entry.title}</span>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={`Penjelasan: ${entry.title}`}
        className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-neutral-300 text-neutral-400 transition hover:border-emerald-400 hover:text-emerald-600"
      >
        <NavIcon name="info" className="h-2.5 w-2.5" strokeWidth={2.6} />
      </button>
      {open ? (
        <span className="absolute left-0 top-6 z-30 w-60 rounded-xl border border-neutral-200 bg-surface p-2.5 text-xs font-normal normal-case leading-snug text-neutral-600 shadow-md">
          {entry.body}
        </span>
      ) : null}
    </span>
  );
}
