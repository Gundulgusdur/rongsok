import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Bank Sampah ERP — Majestic Buana",
    short_name: "BankSampah",
    description:
      "ERP Manajemen Bank Sampah & Pengolahan Limbah Plastik — setoran, produksi daur ulang, gudang, penjualan offtaker.",
    start_url: "/",
    display: "standalone",
    background_color: "#F7F4EC",
    theme_color: "#3D6141",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}