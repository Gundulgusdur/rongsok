/**
 * Katalog menu tunggal (sumber kebenaran).
 * - Sidebar & bottom nav menurunkannya (filter `inNav` + `group`).
 * - Seed role memakai kunci menu sebagai `permissions`.
 * - Halaman admin/portal meminta izin via kunci ini (requireAdmin/requireNasabah).
 * - `icon` = kunci ikon custom (components/shell/icons.tsx).
 */
export type MenuArea = "ADMIN" | "PORTAL";

export type MenuGroup = {
  key: string;
  label: string;
  icon: string;
};

/** Grup navigasi admin — mengikuti alur bisnis (Fase 1). */
export const ADMIN_GROUPS: MenuGroup[] = [
  { key: "ringkasan", label: "Ringkasan", icon: "dashboard" },
  { key: "transaksi", label: "A · Transaksi Harian", icon: "setoran" },
  { key: "produksi", label: "B · Produksi & Gudang", icon: "produksi" },
  { key: "penjualan", label: "C · Penjualan", icon: "penjualan" },
  { key: "keuangan", label: "D · Keuangan & Laporan", icon: "keuangan" },
  { key: "aset", label: "E · Aset & Organisasi", icon: "mesin" },
  { key: "pengaturan", label: "F · Pengaturan", icon: "akun" },
  { key: "analitik", label: "Analitik & Ekspansi", icon: "analitik" },
];

export type MenuDef = {
  /** Kunci izin (stabil; dipakai di Role.permissions & query halaman). */
  key: string;
  label: string;
  href: string;
  /** Kunci ikon (icons.tsx). */
  icon: string;
  area: MenuArea;
  /** Grup navigasi (key ADMIN_GROUPS). */
  group: string;
  /** Tampil di sidebar/bottom nav (jemput diakses dari halaman portal, bukan nav). */
  inNav: boolean;
};

export const MENUS: MenuDef[] = [
  // ---------- Area ADMIN ----------
  { key: "dashboard", label: "Dashboard", href: "/admin", icon: "dashboard", area: "ADMIN", group: "ringkasan", inNav: true },
  { key: "setoran", label: "Setoran", href: "/admin/setoran", icon: "setoran", area: "ADMIN", group: "transaksi", inNav: true },
  { key: "nasabah", label: "Nasabah", href: "/admin/nasabah", icon: "nasabah", area: "ADMIN", group: "transaksi", inNav: true },
  { key: "penjemputan", label: "Penjemputan", href: "/admin/penjemputan", icon: "penjemputan", area: "ADMIN", group: "transaksi", inNav: true },
  { key: "penarikan", label: "Penarikan", href: "/admin/penarikan", icon: "penarikan", area: "ADMIN", group: "transaksi", inNav: true },
  { key: "master-data", label: "Master Data", href: "/admin/master-data", icon: "master-data", area: "ADMIN", group: "produksi", inNav: true },
  { key: "gudang", label: "Gudang", href: "/admin/gudang", icon: "gudang", area: "ADMIN", group: "produksi", inNav: true },
  { key: "produksi", label: "Produksi", href: "/admin/produksi", icon: "produksi", area: "ADMIN", group: "produksi", inNav: true },
  { key: "penjualan", label: "Penjualan", href: "/admin/penjualan", icon: "penjualan", area: "ADMIN", group: "penjualan", inNav: true },
  { key: "keuangan", label: "Keuangan", href: "/admin/keuangan", icon: "keuangan", area: "ADMIN", group: "keuangan", inNav: true },
  { key: "laporan", label: "Laporan", href: "/admin/laporan", icon: "laporan", area: "ADMIN", group: "keuangan", inNav: true },
  { key: "audit-log", label: "Audit Log", href: "/admin/audit-log", icon: "audit-log", area: "ADMIN", group: "keuangan", inNav: true },
  { key: "mesin", label: "Mesin", href: "/admin/mesin", icon: "mesin", area: "ADMIN", group: "aset", inNav: true },
  { key: "cabang", label: "Cabang", href: "/admin/cabang", icon: "cabang", area: "ADMIN", group: "aset", inNav: true },
  { key: "akun", label: "Akun & Role", href: "/admin/akun", icon: "akun", area: "ADMIN", group: "pengaturan", inNav: true },
  { key: "roles", label: "Role & Akses", href: "/admin/roles", icon: "roles", area: "ADMIN", group: "pengaturan", inNav: true },
  { key: "bantuan", label: "Bantuan & Glosarium", href: "/admin/bantuan", icon: "bantuan", area: "ADMIN", group: "pengaturan", inNav: true },
  { key: "analitik", label: "Analitik", href: "/admin/analitik", icon: "analitik", area: "ADMIN", group: "analitik", inNav: true },
  // ---------- Area PORTAL ----------
  { key: "portal", label: "Beranda", href: "/portal", icon: "portal", area: "PORTAL", group: "ringkasan", inNav: true },
  { key: "riwayat", label: "Riwayat", href: "/portal/riwayat", icon: "riwayat", area: "PORTAL", group: "transaksi", inNav: true },
  { key: "tarik", label: "Tarik", href: "/portal/tarik", icon: "tarik", area: "PORTAL", group: "transaksi", inNav: true },
  { key: "jemput", label: "Jemput", href: "/portal/jemput", icon: "jemput", area: "PORTAL", group: "transaksi", inNav: false },
  { key: "harga", label: "Harga", href: "/portal/harga", icon: "harga", area: "PORTAL", group: "penjualan", inNav: true },
  { key: "profil", label: "Profil", href: "/portal/profil", icon: "profil", area: "PORTAL", group: "pengaturan", inNav: true },
];

export function menusByArea(area: MenuArea): MenuDef[] {
  return MENUS.filter((m) => m.area === area);
}

/** Menu admin per grup (urut ADMIN_GROUPS), untuk sidebar ter-grup. */
export function adminMenusByGroup(permissions: readonly string[]) {
  return ADMIN_GROUPS.map((g) => ({
    group: g,
    items: MENUS.filter(
      (m) => m.area === "ADMIN" && m.inNav && m.group === g.key && permissions.includes(m.key),
    ),
  })).filter((s) => s.items.length > 0);
}

/** Menu pertama yang boleh diakses role ini (fallback redirect). */
export function firstAllowedMenu(area: MenuArea, permissions: readonly string[]): MenuDef | null {
  const menu = menusByArea(area).find((m) => permissions.includes(m.key));
  return menu ?? null;
}
