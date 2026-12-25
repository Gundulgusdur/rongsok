import { ModuleStub } from "@/components/module-stub";

export const metadata = { title: "Laporan" };

export default function LaporanPage() {
  return (
    <ModuleStub
      title="Laporan & Ekspor"
      phase={2}
      description="Laporan transaksi, mutasi tabungan, inventori, dan Laba/Rugi — unduh .xlsx dan .pdf untuk internal maupun mitra/CSR."
    />
  );
}