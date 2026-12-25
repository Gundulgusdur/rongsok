/**
 * Format tampilan (Indonesia / WIB).
 * Nilai disimpan sebagai Decimal di DB; format hanya untuk render.
 */

const idrFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat("id-ID", {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatIDR(value: number | string | { toString(): string }): string {
  const n = typeof value === "number" ? value : Number(value.toString());
  return idrFormatter.format(Number.isFinite(n) ? n : 0);
}

/** Berat dalam kg, presisi 2 desimal (contoh: 4,5 kg) */
export function formatKg(value: number | string | { toString(): string }): string {
  const n = typeof value === "number" ? value : Number(value.toString());
  const safe = Number.isFinite(n) ? n : 0;
  return `${numberFormatter.format(safe)} kg`;
}

export function formatNumber(value: number | string | { toString(): string }): string {
  const n = typeof value === "number" ? value : Number(value.toString());
  return numberFormatter.format(Number.isFinite(n) ? n : 0);
}

/** Render tanggal/waktu dalam WIB (Asia/Jakarta) */
const wibDate = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeZone: "Asia/Jakarta",
});

const wibDateTime = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

export function formatDateWIB(value: Date | string): string {
  return wibDate.format(new Date(value));
}

export function formatDateTimeWIB(value: Date | string): string {
  return wibDateTime.format(new Date(value));
}

/** Kunci tanggal WIB (YYYY-MM-DD) untuk nomor transaksi & grouping harian */
export function dateKeyWIB(value: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Asia/Jakarta",
  }).formatToParts(new Date(value));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}`;
}