import { ModuleStub } from "@/components/module-stub";

export const metadata = { title: "Mesin" };

export default function MesinPage() {
  return (
    <ModuleStub
      title="Aset Mesin & Perawatan"
      phase={3}
      description="Registrasi mesin pencacah (MB MC10/MC14/MC20), checklist onboarding 60 hari, jadwal servis & asah pisau, suku cadang, dan indikator kepatuhan garansi."
    />
  );
}