import { ModuleStub } from "@/components/module-stub";

export const metadata = { title: "Tarik Saldo" };

export default function PortalTarikPage() {
  return (
    <ModuleStub
      title="Pengajuan Penarikan"
      phase={1}
      description="Ajukan pencairan saldo (tunai di lokasi atau transfer bank), pilih metode & nominal, lalu pantau statusnya di sini."
    />
  );
}