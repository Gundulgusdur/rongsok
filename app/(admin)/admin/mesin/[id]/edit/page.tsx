import { notFound } from "next/navigation";
import { isUuid } from "@/lib/uuid";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { PageHeader, Card } from "@/components/ui";
import { MachineForm } from "../../machine-form";

export const metadata = { title: "Edit Mesin" };

export default async function EditMachinePage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("mesin");
  const { id } = await params;
  if (!isUuid(id)) notFound(); // slug non-uuid → 404, bukan error uuid

  const machine = await db.orm.public.Machine.where({ id }).first();
  if (!machine) notFound();

  return (
    <div>
      <PageHeader title={`Edit: ${machine.modelName}`} />
      <Card>
        <MachineForm
          values={{
            id: machine.id,
            modelName: machine.modelName,
            serialNo: machine.serialNo,
            capacityMinKg: machine.capacityMinKg,
            capacityMaxKg: machine.capacityMaxKg,
            powerType: machine.powerType,
            purchaseValue: machine.purchaseValue,
            dpAmount: machine.dpAmount,
            purchaseDate: machine.purchaseDate,
            warrantyStatus: machine.warrantyStatus,
            warrantyUntil: machine.warrantyUntil,
            notes: machine.notes,
          }}
        />
      </Card>
    </div>
  );
}