import { ModuleStub } from "@/components/module-stub";

export const metadata = { title: "Harga" };

export default function PortalHargaPage() {
  return (
    <ModuleStub
      title="Katalog Harga & Panduan Pemilahan"
      phase={1}
      description="Harga beli terkini per jenis & warna (read-only) plus panduan visual singkat: botol PET tanpa tutup/label, pisahkan gelas PP, dll."
    />
  );
}