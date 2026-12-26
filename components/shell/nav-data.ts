export type NavItem = {
  label: string;
  href: string;
  icon: string;
  /** Fase implementasi penuh (untuk badge di stub) */
  phase?: 1 | 2 | 3;
};

export const ADMIN_NAV: NavItem[] = [
  { label: "Dashboard", href: "/admin", icon: "📊" },
  { label: "Setoran", href: "/admin/setoran", icon: "⚖️", phase: 1 },
  { label: "Nasabah", href: "/admin/nasabah", icon: "👥", phase: 1 },
  { label: "Penjemputan", href: "/admin/penjemputan", icon: "🛵", phase: 2 },
  { label: "Master Data", href: "/admin/master-data", icon: "🗂️", phase: 1 },
  { label: "Penarikan", href: "/admin/penarikan", icon: "💸", phase: 1 },
  { label: "Produksi", href: "/admin/produksi", icon: "🏭", phase: 2 },
  { label: "Gudang", href: "/admin/gudang", icon: "📦", phase: 2 },
  { label: "Penjualan", href: "/admin/penjualan", icon: "🚚", phase: 2 },
  { label: "Keuangan", href: "/admin/keuangan", icon: "🧾", phase: 2 },
  { label: "Laporan", href: "/admin/laporan", icon: "📈", phase: 2 },
  { label: "Mesin", href: "/admin/mesin", icon: "⚙️", phase: 3 },
  { label: "Cabang", href: "/admin/cabang", icon: "🏢", phase: 3 },
  { label: "Akun & Role", href: "/admin/akun", icon: "🔐" },
  { label: "Audit Log", href: "/admin/audit-log", icon: "📝", phase: 2 },
];

export const PORTAL_NAV: NavItem[] = [
  { label: "Beranda", href: "/portal", icon: "🏠" },
  { label: "Riwayat", href: "/portal/riwayat", icon: "🧾", phase: 1 },
  { label: "Harga", href: "/portal/harga", icon: "🏷️", phase: 1 },
  { label: "Tarik", href: "/portal/tarik", icon: "💸", phase: 1 },
  { label: "Profil", href: "/portal/profil", icon: "👤", phase: 1 },
];