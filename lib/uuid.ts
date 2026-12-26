/**
 * Cek format UUID (v4/v7) — dipakai halaman [id] untuk menolak slug non-uuid
 * (mis. /admin/setoran/new) dengan 404, alih-alih error SQL uuid.
 */
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}
