import { ModuleStub } from "@/components/module-stub";

export const metadata = { title: "Master Data" };

export default function MasterDataPage() {
  return (
    <ModuleStub
      title="Master Data Plastik & Harga"
      phase={1}
      description="Hierarki jenis (PET/PP/LD/HDPE/Residu) × warna × tahap, harga beli & jual per varian dengan tanggal berlaku, serta aturan no-mix."
    />
  );
}