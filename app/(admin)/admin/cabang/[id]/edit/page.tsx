import { notFound } from "next/navigation";
import { isUuid } from "@/lib/uuid";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { PageHeader, Card } from "@/components/ui";
import { BranchForm } from "../../branch-form";

export const metadata = { title: "Edit Cabang" };

export default async function EditBranchPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("cabang");
  const { id } = await params;
  if (!isUuid(id)) notFound(); // slug non-uuid → 404, bukan error uuid

  const branch = await db.orm.public.Branch.where({ id }).first();
  if (!branch) notFound();

  return (
    <div>
      <PageHeader title={`Edit: ${branch.name}`} />
      <Card>
        <BranchForm
          values={{
            id: branch.id,
            code: branch.code,
            name: branch.name,
            address: branch.address,
          }}
        />
      </Card>
    </div>
  );
}