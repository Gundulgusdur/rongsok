import { ModuleStub } from "@/components/module-stub";

export const metadata = { title: "Nasabah" };

export default function NasabahPage() {
  return (
    <ModuleStub
      title="Manajemen Nasabah"
      phase={1}
      description="Pendaftaran penabung sampah (nomor rekening unik, NIK, kontak, metode pencairan), aktivasi/nonaktif akun, dan reset sandi."
    />
  );
}