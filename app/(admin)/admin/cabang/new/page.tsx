import { requireAdmin } from "@/lib/dal";
import { PageHeader, Card } from "@/components/ui";
import { BranchForm } from "../branch-form";

export const metadata = { title: "Tambah Cabang" };

export default async function NewBranchPage() {
  await requireAdmin("cabang");
  return (
    <div>
      <PageHeader title="Tambah Cabang" />
      <Card>
        <BranchForm />
      </Card>
    </div>
  );
}

