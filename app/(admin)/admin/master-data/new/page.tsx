import { requireAdmin } from "@/lib/dal";
import { PageHeader, Card } from "@/components/ui";
import { CategoryForm } from "../category-form";

export const metadata = { title: "Tambah Kategori" };

export default async function NewCategoryPage() {
  await requireAdmin("master-data");
  return (
    <div>
      <PageHeader title="Tambah Kategori Plastik" description="Jenis (polimer) Ã— warna Ã— tahap." />
      <Card>
        <CategoryForm />
      </Card>
    </div>
  );
}

