import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { WAREHOUSES } from "@/lib/services/inventory";
import { formatKg } from "@/lib/format";
import { PageHeader, Table, Th, Td, EmptyRow } from "@/components/ui";
import { BaggingForm } from "./bagging-form";

export const metadata = { title: "Pengemasan Lot" };

export default async function KemasanPage() {
  await requireAdmin("gudang");

  const fgWh = await db.orm.public.Warehouse.where({ code: WAREHOUSES.FG }).first();
  const fgItems = fgWh
    ? await db.orm.public.InventoryItem
        .where((i) => and(i.warehouseId.eq(fgWh.id), i.isActive.eq(true)))
        .include("category")
        .all()
    : [];

  const bulks = fgItems
    .filter((i) => !i.lotNo && Number(i.quantity) > 0 && i.category)
    .map((i) => ({ id: i.id, label: i.category?.name ?? "?", balanceKg: Number(i.quantity) }));

  const lots = fgItems.filter((i) => i.lotNo);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Pengemasan Lot (WH-FG)"
        description="Cacahan (flakes) dikemas per karung dengan nomor lot â€” siap kirim ke offtaker."
      />

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="max-w-xl">
          <BaggingForm bulks={bulks} />
        </div>
        <section>
          <h2 className="mb-2 text-sm font-semibold">Lot Karung Siap Kirim ({lots.length})</h2>
          <Table>
            <thead>
              <tr><Th>Lot</Th><Th>Kategori</Th><Th>Saldo</Th></tr>
            </thead>
            <tbody>
              {lots.map((l) => (
                <tr key={l.id}>
                  <Td className="font-mono text-xs">{l.lotNo}</Td>
                  <Td>{l.category?.name ?? "?"}</Td>
                  <Td>{formatKg(Number(l.quantity))}</Td>
                </tr>
              ))}
              {lots.length === 0 ? <EmptyRow colSpan={3} text="Belum ada lot â€” kemas dari curahan." /> : null}
            </tbody>
          </Table>
        </section>
      </div>
    </div>
  );
}

