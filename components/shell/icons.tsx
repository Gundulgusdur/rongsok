import type { ReactNode } from "react";

/**
 * Set ikon stroke custom (gaya abel-portfolio: viewBox 24, fill none,
 * stroke currentColor, strokeLinecap/Linejoin round, path geometris minimal).
 * Semua ikon digambar sendiri di grid 24×24 — bukan library.
 */
const PATHS: Record<string, ReactNode> = {
  // dashboard — gauge
  dashboard: (
    <>
      <path d="M5 15a7 7 0 0 1 14 0" />
      <path d="M12 15l3.5-3.5" />
      <path d="M4 19h16" />
    </>
  ),
  // setoran — timbangan
  setoran: (
    <>
      <path d="M12 5v15" />
      <path d="M7.5 20h9" />
      <path d="M4.5 8h15" />
      <path d="M4.5 8 2 13h5z" />
      <path d="M19.5 8 17 13h5z" />
    </>
  ),
  // nasabah — users
  nasabah: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5" />
      <circle cx="16.5" cy="9" r="2.6" />
      <path d="M15.6 14.5c2.2.4 3.7 1.9 4.2 4.5" />
    </>
  ),
  // penjemputan — truk
  penjemputan: (
    <>
      <path d="M2.5 7h11v9h-11z" />
      <path d="M13.5 10h4l3 3v3h-7z" />
      <circle cx="6.5" cy="18" r="1.8" />
      <circle cx="17" cy="18" r="1.8" />
    </>
  ),
  // master data — folder
  "master-data": (
    <path d="M3.5 7a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" />
  ),
  // penarikan — dompet
  penarikan: (
    <>
      <path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H18v3.5" />
      <path d="M4 7.5V17a2.5 2.5 0 0 0 2.5 2.5H19a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 19 8.5H6.5" />
      <circle cx="16.5" cy="13.5" r="1.2" />
    </>
  ),
  // produksi — pabrik
  produksi: (
    <>
      <path d="M4 20V8l4.5 3V8l4.5 3V8l4.5 3v9z" />
      <path d="M4 20h16" />
      <path d="M6.5 8V4.5h2V8" />
    </>
  ),
  // gudang — warehouse
  gudang: (
    <>
      <path d="M3 10.5 12 5l9 5.5" />
      <path d="M5 10.5V20h14v-9.5" />
      <path d="M9.5 20v-6h5v6" />
    </>
  ),
  // penjualan — troli
  penjualan: (
    <>
      <path d="M3.5 6h2l2.2 10.5h9.6L19.5 9H7" />
      <circle cx="9.5" cy="19.5" r="1.4" />
      <circle cx="16.5" cy="19.5" r="1.4" />
    </>
  ),
  // keuangan — struk
  keuangan: (
    <>
      <path d="M6.5 3.5h11V20l-1.8-1.4-1.9 1.4-1.9-1.4-1.8 1.4-1.8-1.4-1.8 1.4z" />
      <path d="M9.5 8h5" />
      <path d="M9.5 12h5" />
    </>
  ),
  // laporan — chart naik
  laporan: (
    <>
      <path d="M4 4v16h16" />
      <path d="M7 15l3.5-4 3 2.5L18 8" />
    </>
  ),
  // mesin — cog
  mesin: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5V6M12 18v2.5M3.5 12H6M18 12h2.5M6 6l1.8 1.8M16.2 16.2 18 18M18 6l-1.8 1.8M7.8 16.2 6 18" />
    </>
  ),
  // cabang — gedung
  cabang: (
    <>
      <path d="M5 20V6.5L12 4l7 2.5V20" />
      <path d="M3.5 20h17" />
      <path d="M9.5 20v-4.5h5V20" />
      <path d="M9 9.5h1.5M13.5 9.5H15M9 13h1.5M13.5 13H15" />
    </>
  ),
  // akun — user + cog
  akun: (
    <>
      <circle cx="10" cy="8" r="3.2" />
      <path d="M4.5 19c.6-3.2 2.8-5 5.5-5c1 0 2 .3 2.8.8" />
      <circle cx="17" cy="16.5" r="2.2" />
      <path d="M17 13.6v1.2M17 18.2v1.2M14.1 16.5h1.2M18.7 16.5h1.2" />
    </>
  ),
  // roles — kunci
  roles: (
    <>
      <circle cx="8" cy="14" r="3.5" />
      <path d="M10.5 11.5 19 3" />
      <path d="M16 6l2.5 2.5" />
      <path d="M13.5 8.5 16 11" />
    </>
  ),
  // audit log — daftar
  "audit-log": (
    <>
      <path d="M8.5 6h11M8.5 10h11M8.5 14h11M8.5 18h7" />
      <path d="M4.5 6h.01M4.5 10h.01M4.5 14h.01M4.5 18h.01" />
    </>
  ),
  // portal / beranda — rumah
  portal: (
    <>
      <path d="M4 11 12 4l8 7" />
      <path d="M6 9.5V20h12V9.5" />
      <path d="M10 20v-5h4v5" />
    </>
  ),
  // riwayat — jam panah
  riwayat: (
    <>
      <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" />
      <path d="M4.5 4.5V8h3.5" />
      <path d="M12 8.5V12l2.5 1.5" />
    </>
  ),
  // harga — tag
  harga: (
    <>
      <path d="M4 4h7l9 9-7 7-9-9z" />
      <circle cx="8.5" cy="8.5" r="1.4" />
    </>
  ),
  // jemput — pin lokasi
  jemput: (
    <>
      <path d="M12 21s-6.5-6-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15 12 21 12 21z" />
      <circle cx="12" cy="10.5" r="2.2" />
    </>
  ),
  // profil — user
  profil: (
    <>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 19.5c.8-3.6 3.4-5.5 7-5.5s6.2 1.9 7 5.5" />
    </>
  ),
  // recycle — loop daur ulang
  recycle: (
    <>
      <path d="M19.5 12a7.5 7.5 0 1 1-2.6-5.7" />
      <path d="M19.8 4.5v4h-4" />
    </>
  ),
  // leaf — daun
  leaf: (
    <>
      <path d="M6 18C6 10 11 5 19 5c0 8-5 13-13 13z" />
      <path d="M6 18c3-5 7-8 10-9.5" />
    </>
  ),
  // check (persis gaya Abel)
  check: <path d="M5 13l4.5 4.5L19 7.5" />,
  // arrow up-right (persis gaya Abel)
  "arrow-up-right": <path d="M7 17 17 7M7 7h10v10" />,
  // analitik — pie chart
  analitik: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 12V3.5" />
      <path d="M12 12l6.5 4.5" />
    </>
  ),
  // bantuan — buku
  bantuan: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19.5v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
      <path d="M4 5.5v15" />
      <path d="M8 7.5h7M8 10.5h7" />
    </>
  ),
  // info — lingkaran i
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5" />
      <path d="M12 8h.01" />
    </>
  ),
  // logout — keluar dari sesi
  logout: (
    <>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </>
  ),

  // fallback
  circle: <circle cx="12" cy="12" r="7" />,
};

export function Icon({
  name,
  className = "h-4 w-4",
  strokeWidth = 2.3,
}: {
  name: string;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {PATHS[name] ?? PATHS.circle}
    </svg>
  );
}

