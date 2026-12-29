import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { listCatalog } from "@/lib/services/pricing";
import { PageHeader } from "@/components/ui";
import { RawIntakeForm, SuppliesIntakeForm } from "./intake-forms";

export const metadata = { title: "Pemasukan Gudang" };

export default async function GudangMasukPage() {
  await requireAdmin("gudang");

  const [catalog, consumables] = await Promise.all([
    listCatalog({ onlyActive: true }),
    db.orm.public.ConsumableItem
      .where((c) => c.isActive.eq(true))
      .orderBy((c) => c.name.asc())
      .all(),
  ]);

  return (
    <div className="space-y-4">
      <PageHeader title="Pemasukan Gudang" description="Bahan baku (WH-RAW) dan bahan habis pakai/suku cadang (WH-SUP)." />
      <div className="grid gap-3 lg:grid-cols-2">
        <RawIntakeForm categories={catalog.map((c) => ({ id: c.id, name: c.name }))} />
        <SuppliesIntakeForm
          consumables={consumables.map((c) => ({ id: c.id, name: c.name, unit: c.unit }))}
        />
      </div>
    </div>
  );
}

