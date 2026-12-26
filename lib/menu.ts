/**
 * Katalog menu tunggal (sumber kebenaran).
 * - Sidebar & bottom nav menurunkannya (filter `inNav`).
 * - Seed role memakai kunci menu sebagai `permissions`.
 * - Halaman admin/portal meminta izin via kunci ini (requireAdmin/requireNasabah).
 */
export type MenuArea = "ADMIN" | "PORTAL";

export type MenuDef = {
  /** Kunci izin (stabil; dipakai di Role.permissions & query halaman). */
  key: string;
  label: string;
  href: string;
  icon: string;
  area: MenuArea;
  /** Tampil di sidebar/bottom nav (jemput diakses dari halaman portal, bukan nav). */
  inNav: boolean;
};

export const MENUS: MenuDef[] = [
  // ---------- Area ADMIN ----------
  { key: "dashboard", label: "Dashboard", href: "/admin", icon: "📊", area: "ADMIN", inNav: true },
  { key: "setoran", label: "Setoran", href: "/admin/setoran", icon: "⚖️", area: "ADMIN", inNav: true },
  { key: "nasabah", label: "Nasabah", href: "/admin/nasabah", icon: "👥", area: "ADMIN", inNav: true },
  { key: "penjemputan", label: "Penjemputan", href: "/admin/penjemputan", icon: "🛵", area: "ADMIN", inNav: true },
  { key: "master-data", label: "Master Data", href: "/admin/master-data", icon: "🗂️", area: "ADMIN", inNav: true },
  { key: "penarikan", label: "Penarikan", href: "/admin/penarikan", icon: "💸", area: "ADMIN", inNav: true },
  { key: "produksi", label: "Produksi", href: "/admin/produksi", icon: "🏭", area: "ADMIN", inNav: true },
  { key: "gudang", label: "Gudang", href: "/admin/gudang", icon: "📦", area: "ADMIN", inNav: true },
  { key: "penjualan", label: "Penjualan", href: "/admin/penjualan", icon: "🚚", area: "ADMIN", inNav: true },
  { key: "keuangan", label: "Keuangan", href: "/admin/keuangan", icon: "🧾", area: "ADMIN", inNav: true },
  { key: "laporan", label: "Laporan", href: "/admin/laporan", icon: "📈", area: "ADMIN", inNav: true },
  { key: "mesin", label: "Mesin", href: "/admin/mesin", icon: "⚙️", area: "ADMIN", inNav: true },
  { key: "cabang", label: "Cabang", href: "/admin/cabang", icon: "🏢", area: "ADMIN", inNav: true },
  { key: "akun", label: "Akun & Role", href: "/admin/akun", icon: "🔐", area: "ADMIN", inNav: true },
  { key: "roles", label: "Role & Akses", href: "/admin/roles", icon: "🧩", area: "ADMIN", inNav: true },
  { key: "audit-log", label: "Audit Log", href: "/admin/audit-log", icon: "📝", area: "ADMIN", inNav: true },
  // ---------- Area PORTAL ----------
  { key: "portal", label: "Beranda", href: "/portal", icon: "🏠", area: "PORTAL", inNav: true },
  { key: "riwayat", label: "Riwayat", href: "/portal/riwayat", icon: "🧾", area: "PORTAL", inNav: true },
  { key: "harga", label: "Harga", href: "/portal/harga", icon: "🏷️", area: "PORTAL", inNav: true },
  { key: "tarik", label: "Tarik", href: "/portal/tarik", icon: "💸", area: "PORTAL", inNav: true },
  { key: "jemput", label: "Jemput", href: "/portal/jemput", icon: "🛵", area: "PORTAL", inNav: false },
  { key: "profil", label: "Profil", href: "/portal/profil", icon: "👤", area: "PORTAL", inNav: true },
];

export function menusByArea(area: MenuArea): MenuDef[] {
  return MENUS.filter((m) => m.area === area);
}

/** Menu pertama yang boleh diakses role ini (fallback redirect). */
export function firstAllowedMenu(area: MenuArea, permissions: readonly string[]): MenuDef | null {
  const menu = menusByArea(area).find((m) => permissions.includes(m.key));
  return menu ?? null;
}
