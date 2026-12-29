import { requireAdmin } from "@/lib/dal";
import { PageHeader, Card } from "@/components/ui";
import { MachineForm } from "../machine-form";

export const metadata = { title: "Tambah Mesin" };

export default async function NewMachinePage() {
  await requireAdmin("mesin");
  return (
    <div>
      <PageHeader title="Tambah Aset Mesin" description="Spek referensi seed: MB MC20 / MC14 / MC10 Plus." />
      <Card>
        <MachineForm />
      </Card>
    </div>
  );
}

