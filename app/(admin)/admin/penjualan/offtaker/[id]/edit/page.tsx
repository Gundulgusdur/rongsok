import { notFound } from "next/navigation";
import { isUuid } from "@/lib/uuid";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { PageHeader, Card } from "@/components/ui";
import { OfftakerForm } from "../../offtaker-form";

export const metadata = { title: "Edit Offtaker" };

export default async function EditOfftakerPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("penjualan");
  const { id } = await params;
  if (!isUuid(id)) notFound(); // slug non-uuid → 404, bukan error uuid

  const offtaker = await db.orm.public.Offtaker.where({ id }).first();
  if (!offtaker) notFound();

  return (
    <div>
      <PageHeader title={`Edit: ${offtaker.name}`} />
      <Card>
        <OfftakerForm
          values={{
            id: offtaker.id,
            name: offtaker.name,
            contactPhone: offtaker.contactPhone,
            address: offtaker.address,
            qcSpecs: offtaker.qcSpecs,
            freePickupZones: [...offtaker.freePickupZones],
            truckCapacityKg: offtaker.truckCapacityKg,
            isActive: offtaker.isActive,
          }}
        />
      </Card>
    </div>
  );
}