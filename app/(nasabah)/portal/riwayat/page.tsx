import { ModuleStub } from "@/components/module-stub";

export const metadata = { title: "Riwayat" };

export default function PortalRiwayatPage() {
  return (
    <ModuleStub
      title="Riwayat Setoran & Penarikan"
      phase={1}
      description="Daftar kronologis transaksi dengan filter tanggal, rincian jenis/warna, berat, harga satuan saat transaksi, dan status penarikan."
    />
  );
}