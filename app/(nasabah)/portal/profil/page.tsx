import { ModuleStub } from "@/components/module-stub";

export const metadata = { title: "Profil" };

export default function PortalProfilPage() {
  return (
    <ModuleStub
      title="Profil & Pengaturan"
      phase={1}
      description="Edit data profil dasar (nama, alamat, rekening) dan ganti kata sandi."
    />
  );
}