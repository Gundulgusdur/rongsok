import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { WAREHOUSES } from "@/lib/services/inventory";
import { PageHeader } from "@/components/ui";
import { ShipmentForm } from "./shipment-form";

export const metadata = { title: "Surat Jalan Baru" };

export default async function NewShipmentPage() {
  await requireAdmin("penjualan");

  const [offtakers, fgWh] = await Promise.all([
    db.orm.public.Offtaker
      .where((o) => o.isActive.eq(true))
      .orderBy((o) => o.name.asc())
      .all(),
    db.orm.public.Warehouse.where({ code: WAREHOUSES.FG }).first(),
  ]);

  const fgLots = fgWh
    ? await db.orm.public.InventoryItem
        .where((i) => and(i.warehouseId.eq(fgWh.id), i.isActive.eq(true)))
        .include("category")
        .all()
    : [];

  const catMap = new Map<string, string>();
  const catIds = [...new Set(fgLots.map((l) => l.categoryId).filter(Boolean))] as string[];
  if (catIds.length) {
    const cats = await db.orm.public.PlasticCategory.where((c) => c.id.in(catIds)).all();
    for (const c of cats) catMap.set(c.id, c.name);
  }

  return (
    <div>
      <PageHeader
        title="Surat Jalan Baru"
        description="Manifest muatan per lot karung â€” kapasitas armada divalidasi, biaya ekspedisi/kg dihitung otomatis."
      />
      <ShipmentForm
        offtakers={offtakers.map((o) => ({
          id: o.id,
          name: o.name,
          capacityKg: o.truckCapacityKg ? Number(o.truckCapacityKg) : null,
          freeZones: [...o.freePickupZones],
        }))}
        lots={fgLots.map((l) => ({
          id: l.id,
          label: `${catMap.get(l.categoryId ?? "") ?? "?"}${l.lotNo ? ` Â· Lot ${l.lotNo}` : ""}`,
          balanceKg: Number(l.quantity),
        }))}
      />
    </div>
  );
}

