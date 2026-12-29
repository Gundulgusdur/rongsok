"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-xl border-2 border-ink bg-emerald-300 px-4 py-2 text-sm font-bold text-ink shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
    >
      🖨 Cetak
    </button>
  );
}