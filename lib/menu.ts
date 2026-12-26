/**
 * Katalog menu tunggal (sumber kebenaran).
 * - Sidebar & bottom nav menurunkannya (filter `inNav`).
 * - Seed role memakai kunci menu sebagai `permissions`.
 * - Halaman admin/portal meminta izin via kunci ini (requireAdmin/requireNasabah).
 * - `icon` = kunci ikon Lucide (lihat components/shell/nav-icons.tsx).
 */
export type MenuArea = "ADMIN" | "PORTAL";

export type MenuDef = {
  /** Kunci izin (stabil; dipakai di Role.permissions & query halaman). */
  key: string;
  label: string;
  href: string;
  /** Kunci ikon (nav-icons). */
  icon: string;
  area: MenuArea;
  /** Tampil di sidebar/bottom nav (jemput diakses dari halaman portal, bukan nav). */
  inNav: boolean;
};

export const MENUS: MenuDef[] = [
  // ---------- Area ADMIN ----------
  { key: "dashboard", label: "Dashboard", href: "/admin", icon: "dashboard", area: "ADMIN", inNav: true },
  { key: "setoran", label: "Setoran", href: "/admin/setoran", icon: "setoran", area: "ADMIN", inNav: true },
  { key: "nasabah", label: "Nasabah", href: "/admin/nasabah", icon: "nasabah", area: "ADMIN", inNav: true },
  { key: "penjemputan", label: "Penjemputan", href: "/admin/penjemputan", icon: "penjemputan", area: "ADMIN", inNav: true },
  { key: "master-data", label: "Master Data", href: "/admin/master-data", icon: "master-data", area: "ADMIN", inNav: true },
  { key: "penarikan", label: "Penarikan", href: "/admin/penarikan", icon: "penarikan", area: "ADMIN", inNav: true },
  { key: "produksi", label: "Produksi", href: "/admin/produksi", icon: "produksi", area: "ADMIN", inNav: true },
  { key: "gudang", label: "Gudang", href: "/admin/gudang", icon: "gudang", area: "ADMIN", inNav: true },
  { key: "penjualan", label: "Penjualan", href: "/admin/penjualan", icon: "penjualan", area: "ADMIN", inNav: true },
  { key: "keuangan", label: "Keuangan", href: "/admin/keuangan", icon: "keuangan", area: "ADMIN", inNav: true },
  { key: "laporan", label: "Laporan", href: "/admin/laporan", icon: "laporan", area: "ADMIN", inNav: true },
  { key: "mesin", label: "Mesin", href: "/admin/mesin", icon: "mesin", area: "ADMIN", inNav: true },
  { key: "cabang", label: "Cabang", href: "/admin/cabang", icon: "cabang", area: "ADMIN", inNav: true },
  { key: "akun", label: "Akun & Role", href: "/admin/akun", icon: "akun", area: "ADMIN", inNav: true },
  { key: "roles", label: "Role & Akses", href: "/admin/roles", icon: "roles", area: "ADMIN", inNav: true },
  { key: "audit-log", label: "Audit Log", href: "/admin/audit-log", icon: "audit-log", area: "ADMIN", inNav: true },
  // ---------- Area PORTAL ----------
  { key: "portal", label: "Beranda", href: "/portal", icon: "portal", area: "PORTAL", inNav: true },
  { key: "riwayat", label: "Riwayat", href: "/portal/riwayat", icon: "riwayat", area: "PORTAL", inNav: true },
  { key: "harga", label: "Harga", href: "/portal/harga", icon: "harga", area: "PORTAL", inNav: true },
  { key: "tarik", label: "Tarik", href: "/portal/tarik", icon: "tarik", area: "PORTAL", inNav: true },
  { key: "jemput", label: "Jemput", href: "/portal/jemput", icon: "jemput", area: "PORTAL", inNav: false },
  { key: "profil", label: "Profil", href: "/portal/profil", icon: "profil", area: "PORTAL", inNav: true },
];

export function menusByArea(area: MenuArea): MenuDef[] {
  return MENUS.filter((m) => m.area === area);
}

/** Menu pertama yang boleh diakses role ini (fallback redirect). */
export function firstAllowedMenu(area: MenuArea, permissions: readonly string[]): MenuDef | null {
  const menu = menusByArea(area).find((m) => permissions.includes(m.key));
  return menu ?? null;
}
