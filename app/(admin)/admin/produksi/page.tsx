import { ModuleStub } from "@/components/module-stub";

export const metadata = { title: "Produksi" };

export default function ProduksiPage() {
  return (
    <ModuleStub
      title="Operasional Produksi"
      phase={2}
      description="Perintah kerja batch (sortasi → pencacahan → pencucian), no-mix rule per jenis/warna, hitung rendemen & residu, serta konsumsi Caustic/Texapon/listrik/solar per batch."
    />
  );
}