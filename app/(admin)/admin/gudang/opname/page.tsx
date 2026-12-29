import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { PageHeader } from "@/components/ui";
import { OpnameForm } from "./opname-form";

export const metadata = { title: "Stock Opname" };

export default async function GudangOpnamePage() {
  await requireAdmin("gudang");

  const [warehouses, items] = await Promise.all([
    db.orm.public.Warehouse.all(),
    db.orm.public.InventoryItem
      .where((i) => i.isActive.eq(true))
      .include("category")
      .include("consumable")
      .all(),
  ]);

  const whCode = new Map(warehouses.map((w) => [w.id, w.code]));
  const opnameItems = items.map((i) => ({
    id: i.id,
    warehouseCode: whCode.get(i.warehouseId) ?? "?",
    name: i.consumable?.name ?? i.category?.name ?? (i.lotNo ? `Lot ${i.lotNo}` : "(item)"),
    unit: i.unit,
    balance: Number(i.quantity),
  }));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Stock Opname"
        description="Hitung fisik berkala per gudang â€” antisipasi susut simpan / kadar air. Selisih butuh otorisasi admin."
      />
      <div className="max-w-3xl">
        <OpnameForm items={opnameItems} />
      </div>
    </div>
  );
}

