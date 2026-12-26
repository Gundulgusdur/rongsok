/**
 * Normalisasi sslmode pada URL koneksi.
 *
 * pg-connection-string v3 memperlakukan `prefer` / `require` / `verify-ca`
 * sebagai alias `verify-full` (dengan security warning). Menulis `verify-full`
 * secara eksplisit = perilaku identik tanpa warning.
 */
export function normalizeDbUrl(url: string): string {
  return url
    .replace("sslmode=require", "sslmode=verify-full")
    .replace("sslmode=prefer", "sslmode=verify-full")
    .replace("sslmode=verify-ca", "sslmode=verify-full");
}
