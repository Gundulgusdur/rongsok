import { notFound } from "next/navigation";
import { isUuid } from "@/lib/uuid";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { PageHeader, Card } from "@/components/ui";
import { CategoryForm } from "../../category-form";

export const metadata = { title: "Edit Kategori" };

export default async function EditCategoryPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("master-data");
  const { id } = await params;
  if (!isUuid(id)) notFound(); // slug non-uuid → 404, bukan error uuid

  const category = await db.orm.public.PlasticCategory.where({ id }).first();
  if (!category) notFound();

  return (
    <div>
      <PageHeader title={`Edit: ${category.name}`} />
      <Card>
        <CategoryForm
          values={{
            id: category.id,
            name: category.name,
            polymerCode: category.polymerCode,
            color: category.color,
            stage: category.stage,
            description: category.description,
            isActive: category.isActive,
            sortOrder: category.sortOrder,
          }}
        />
      </Card>
    </div>
  );
}