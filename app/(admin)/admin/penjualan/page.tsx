import { ModuleStub } from "@/components/module-stub";

export const metadata = { title: "Penjualan" };

export default function PenjualanPage() {
  return (
    <ModuleStub
      title="Penjualan Offtaker & Ekspedisi"
      phase={2}
      description="Master offtaker + kriteria QC, surat jalan & manifest (validasi kapasitas armada), kalkulator biaya ekspedisi per kg, rekonsiliasi berat kirim vs terima, dan faktur."
    />
  );
}