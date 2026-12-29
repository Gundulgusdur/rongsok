import { requireAdmin } from "@/lib/dal";
import { PageHeader, Card } from "@/components/ui";
import { OfftakerForm } from "../offtaker-form";

export const metadata = { title: "Tambah Offtaker" };

export default async function NewOfftakerPage() {
  await requireAdmin("penjualan");
  return (
    <div>
      <PageHeader title="Tambah Offtaker" />
      <Card>
        <OfftakerForm />
      </Card>
    </div>
  );
}

