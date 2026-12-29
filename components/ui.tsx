import type { ReactNode } from "react";

/** Primitif UI kecil bergaya konsisten (Tailwind murni â€” tanpa shadcn di MVP). */

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: ReactNode;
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
      className={`rounded-[14px] border-2 border-ink bg-surface p-4 shadow-md ${className}`}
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
  // Chip brutal: solid aksen cerah + border ink + teks ink
  const tones: Record<string, string> = {
    neutral: "bg-surface text-ink",
    green: "bg-blue-200 text-ink",
    amber: "bg-amber-300 text-ink",
    red: "bg-red-300 text-ink",
    blue: "bg-blue-200 text-ink",
  };
  return (
    <span
      className={`inline-block rounded-lg border-2 border-ink px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider shadow-sm ${tones[tone]}`}
    >
      {children}
    </span>
  );
}

export function ErrorBanner({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p className="rounded-xl border-2 border-ink bg-red-100 px-3 py-2.5 text-sm font-medium text-red-700 shadow-sm">
      {message}
    </p>
  );
}

/** Input besar & mudah disentuh (text-base mencegah zoom iOS saat fokus). */
export const inputCls =
  "w-full rounded-xl border-2 border-ink bg-surface px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-emerald-300 sm:text-sm";
export const selectCls = inputCls;
export const textareaCls = inputCls;

export function Field({
  label,
  children,
  hint,
}: {
  label: ReactNode;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="mb-3 block">
      <span className="mb-1 block text-xs font-bold text-ink">{label}</span>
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
      className={`rounded-xl border-2 border-ink bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0.5 active:shadow-sm disabled:opacity-60 sm:py-2 ${className}`}
    >
      {pending ? "Memprosesâ€¦" : children}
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
      className={`rounded-xl border-2 border-ink bg-surface px-3.5 py-2 text-xs font-bold text-ink shadow-sm transition hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:shadow-sm sm:py-1.5 ${className}`}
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
      className={`rounded-xl border-2 border-ink bg-red-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:shadow-sm disabled:opacity-60 sm:py-1.5 ${className}`}
    >
      {pending ? "â€¦" : children}
    </button>
  );
}

export function Table({ children }: { children: ReactNode }) {
  return (
    <div className="tbl overflow-x-auto rounded-[14px] border-2 border-ink bg-surface shadow-md" data-lenis-prevent>
      <table className="w-full text-left text-sm">{children}</table>
    </div>
  );
}

export function Th({ children }: { children?: ReactNode }) {
  return (
    <th className="border-b-2 border-ink bg-ink px-3 py-2 text-xs font-bold uppercase tracking-wider text-paper">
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
      className={`border-b-2 border-neutral-200 px-3 py-3 align-middle sm:py-2 ${className}`}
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

