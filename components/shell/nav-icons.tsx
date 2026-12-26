"use client";

import {
  LuLayoutDashboard,
  LuScale,
  LuUsers,
  LuTruck,
  LuFolder,
  LuWallet,
  LuFactory,
  LuWarehouse,
  LuShoppingCart,
  LuReceipt,
  LuTrendingUp,
  LuCog,
  LuBuilding2,
  LuUserCog,
  LuKeyRound,
  LuHistory,
  LuHouse,
  LuTag,
  LuUser,
  LuRecycle,
  LuLeaf,
  LuCircle,
} from "react-icons/lu";
import type { IconType } from "react-icons";

/**
 * Ikon stroke (gaya Lucide — sama spirit inline-SVG strokeWidth di abel-portfolio).
 * Kunci = kunci menu (lib/menu.ts) + ikon brand/tema.
 */
const ICONS: Record<string, IconType> = {
  dashboard: LuLayoutDashboard,
  setoran: LuScale,
  nasabah: LuUsers,
  penjemputan: LuTruck,
  "master-data": LuFolder,
  penarikan: LuWallet,
  produksi: LuFactory,
  gudang: LuWarehouse,
  penjualan: LuShoppingCart,
  keuangan: LuReceipt,
  laporan: LuTrendingUp,
  mesin: LuCog,
  cabang: LuBuilding2,
  akun: LuUserCog,
  roles: LuKeyRound,
  "audit-log": LuHistory,
  portal: LuHouse,
  riwayat: LuHistory,
  harga: LuTag,
  tarik: LuWallet,
  jemput: LuTruck,
  profil: LuUser,
  recycle: LuRecycle,
  leaf: LuLeaf,
};

export function NavIcon({
  name,
  className = "h-4 w-4",
  strokeWidth = 2.2,
}: {
  name: string;
  className?: string;
  strokeWidth?: number;
}) {
  const Cmp = ICONS[name] ?? LuCircle;
  return <Cmp className={className} strokeWidth={strokeWidth} aria-hidden />;
}
