import { ModuleStub } from "@/components/module-stub";

export const metadata = { title: "Setoran" };

export default function SetoranPage() {
  return (
    <ModuleStub
      title="Setoran Sampah"
      phase={1}
      description="Input penimbangan multi-item per nasabah (jenis + warna), kalkulasi otomatis, struk digital 58/80mm, dan jurnal pembalik untuk koreksi."
    />
  );
}