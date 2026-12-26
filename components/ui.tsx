import type { ReactNode } from "react";

/** Primitif UI kecil bergaya konsisten (Tailwind murni — tanpa shadcn di MVP). */

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 className="font-display text-xl font-extrabold tracking-tight">{title}</h1>
        {description ? <p className="mt-0.5 text-sm text-neutral-500">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-3xl border-2 border-neutral-300 bg-surface p-4 shadow-[4px_4px_0_0_rgba(25,22,17,0.10)] ${className}`}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  tone = "neutral",
}: {
  children: ReactNode;
  tone?: "neutral" | "green" | "amber" | "red" | "blue";
}) {
  const tones: Record<string, string> = {
    neutral: "bg-neutral-100 text-neutral-600",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    red: "bg-red-50 text-red-700",
    blue: "bg-blue-50 text-blue-700",
  };
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${tones[tone]}`}>
      {children}
    </span>
  );
}

export function ErrorBanner({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p className="rounded-xl bg-red-50 px-3 py-2.5 text-sm text-red-700">{message}</p>
  );
}

/** Input besar & mudah disentuh (text-base mencegah zoom iOS saat fokus). */
export const inputCls =
  "w-full rounded-xl border border-neutral-300 bg-surface px-3 py-2.5 text-base outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 sm:text-sm";
export const selectCls = inputCls;
export const textareaCls = inputCls;

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="mb-3 block">
      <span className="mb-1 block text-xs font-medium text-neutral-600">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-[11px] text-neutral-400">{hint}</span> : null}
    </label>
  );
}

export function PrimaryButton({
  children,
  pending,
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { pending?: boolean }) {
  return (
    <button
      {...rest}
      disabled={pending || rest.disabled}
      className={`rounded-xl border-2 border-emerald-800 bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-[3px_3px_0_0_#191611] transition hover:bg-emerald-700 active:translate-x-0.5 active:translate-y-0.5 active:shadow-[1px_1px_0_0_#191611] disabled:opacity-60 disabled:shadow-none sm:py-2 ${className}`}
    >
      {pending ? "Memproses…" : children}
    </button>
  );
}

export function SecondaryButton({
  children,
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      className={`rounded-xl border-2 border-neutral-300 bg-surface px-3.5 py-2 text-xs font-semibold text-neutral-700 shadow-[2px_2px_0_0_rgba(25,22,17,0.10)] transition hover:bg-neutral-100 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none sm:py-1.5 ${className}`}
    >
      {children}
    </button>
  );
}

export function DangerButton({
  children,
  pending,
  className = "",
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { pending?: boolean }) {
  return (
    <button
      {...rest}
      disabled={pending || rest.disabled}
      className={`rounded-xl border-2 border-red-700 bg-red-600 px-3.5 py-2 text-xs font-bold text-white shadow-[2px_2px_0_0_#191611] transition hover:bg-red-700 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-60 sm:py-1.5 ${className}`}
    >
      {pending ? "…" : children}
    </button>
  );
}

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="tbl overflow-x-auto rounded-3xl border-2 border-neutral-300 bg-surface shadow-[4px_4px_0_0_rgba(25,22,17,0.10)]" data-lenis-prevent>
      <table className="w-full text-left text-sm">{children}</table>
    </div>
  );
}

export function Th({ children }: { children?: ReactNode }) {
  return (
    <th className="border-b border-neutral-300 bg-neutral-50 px-3 py-2 text-xs font-semibold text-neutral-500">
      {children}
    </th>
  );
}

export function Td({
  children,
  className = "",
  colSpan,
}: {
  children: ReactNode;
  className?: string;
  colSpan?: number;
}) {
  return (
    <td
      colSpan={colSpan}
      className={`border-b border-neutral-100 px-3 py-3 align-middle sm:py-2 ${className}`}
    >
      {children}
    </td>
  );
}

export function EmptyRow({ colSpan, text }: { colSpan: number; text: string }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-3 py-6 text-center text-sm text-neutral-400">
        {text}
      </td>
    </tr>
  );
}