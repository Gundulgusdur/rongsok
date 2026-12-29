import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { WAREHOUSES } from "@/lib/services/inventory";
import { formatKg } from "@/lib/format";
import { PageHeader, Table, Th, Td, EmptyRow } from "@/components/ui";
import { SortForm } from "./sort-form";

export const metadata = { title: "Sortasi" };

export default async function GudangSortasiPage() {
  await requireAdmin("gudang");

  const rawWh = await db.orm.public.Warehouse.where({ code: WAREHOUSES.RAW }).first();
  const rawItems = rawWh
    ? await db.orm.public.InventoryItem
        .where((i) => and(i.warehouseId.eq(rawWh.id), i.isActive.eq(true)))
        .include("category")
        .all()
    : [];

  const rawOptions = rawItems
    .filter((i) => Number(i.quantity) > 0 && i.category)
    .map((i) => ({ id: i.id, name: i.category?.name ?? "?", balanceKg: Number(i.quantity) }))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Sortasi"
        description="Pisahkan bahan WH-RAW per jenis & warna â†’ WH-SORT. Residu (tutup/label/kotoran) dicatat agar stok seimbang."
      />

      <div className="max-w-xl">
        <SortForm rawItems={rawOptions} />
      </div>

      <section>
        <h2 className="mb-2 text-sm font-semibold">Stok WH-RAW saat ini</h2>
        <Table>
          <thead>
            <tr><Th>Kategori</Th><Th>Saldo</Th></tr>
          </thead>
          <tbody>
            {rawOptions.map((r) => (
              <tr key={r.id}>
                <Td className="font-medium">{r.name}</Td>
                <Td>{formatKg(r.balanceKg)}</Td>
              </tr>
            ))}
            {rawOptions.length === 0 ? <EmptyRow colSpan={2} text="WH-RAW kosong â€” catat pemasukan dulu." /> : null}
          </tbody>
        </Table>
      </section>
    </div>
  );
}

