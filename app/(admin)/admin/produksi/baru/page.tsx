import { requireAdmin } from "@/lib/dal";
import { and } from "@prisma/orm-postgres/orm-client";
import { listCatalog } from "@/lib/services/pricing";
import { db } from "@/prisma/db";
import { WAREHOUSES } from "@/lib/services/inventory";
import { PageHeader } from "@/components/ui";
import { BatchForm } from "./batch-form";

export const metadata = { title: "Batch Produksi Baru" };

export default async function NewBatchPage() {
  await requireAdmin("produksi");

  const [catalog, machines, sortWh] = await Promise.all([
    listCatalog({ stage: "SORTED", onlyActive: true }),
    db.orm.public.Machine.all(),
    db.orm.public.Warehouse.where({ code: WAREHOUSES.SORT }).first(),
  ]);

  const sortItems = sortWh
    ? await db.orm.public.InventoryItem
        .where((i) => and(i.warehouseId.eq(sortWh.id), i.isActive.eq(true)))
        .all()
    : [];
  const stockByCat = new Map(sortItems.map((i) => [i.categoryId ?? "", Number(i.quantity)]));

  return (
    <div>
      <PageHeader
        title="Batch Produksi Baru"
        description="Sortasi â†’ pencacahan â†’ pencucian. Selesaikan batch untuk mencatat output, residu & rendemen."
      />
      <BatchForm
        categories={catalog.map((c) => ({
          id: c.id,
          name: c.name,
          stockKg: stockByCat.get(c.id) ?? 0,
        }))}
        machines={machines.map((m) => ({
          id: m.id,
          modelName: m.modelName,
          capacity: `${m.capacityMinKg}â€“${m.capacityMaxKg}`,
          powerType: m.powerType ?? "-",
        }))}
      />
    </div>
  );
}

