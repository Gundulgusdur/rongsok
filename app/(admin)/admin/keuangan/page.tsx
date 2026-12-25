import { ModuleStub } from "@/components/module-stub";

export const metadata = { title: "Keuangan" };

export default function KeuanganPage() {
  return (
    <ModuleStub
      title="Keuangan & Margin"
      phase={2}
      description="Pemisahan kas operasional vs dana titipan (liabilitas saldo nasabah), Laba/Rugi per jenis & warna plastik, margin bersih per kg, arus kas, dan pengeluaran."
    />
  );
}