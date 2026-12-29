import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { formatKg, formatDateTimeWIB } from "@/lib/format";
import { PageHeader, Table, Th, Td, EmptyRow, Badge } from "@/components/ui";

export const metadata = { title: "Daftar Stok" };

export default async function GudangStokPage() {
  await requireAdmin("gudang");

  const [warehouses, items, movements] = await Promise.all([
    db.orm.public.Warehouse.all(),
    db.orm.public.InventoryItem
      .where((i) => i.isActive.eq(true))
      .include("category")
      .include("consumable")
      .all(),
    db.orm.public.InventoryMovement
      .orderBy((m) => m.createdAt.desc())
      .limit(50)
      .all(),
  ]);

  const whName = new Map(warehouses.map((w) => [w.id, w.code]));
  const itemName = (i: (typeof items)[number]) =>
    i.consumable?.name ?? i.category?.name ?? (i.lotNo ? `Lot ${i.lotNo}` : "(item)");

  return (
    <div className="space-y-5">
      <PageHeader title="Daftar Stok" description="Saldo per item di setiap gudang." />

      {warehouses.map((w) => {
        const whItems = items.filter((i) => i.warehouseId === w.id);
        return (
          <section key={w.id}>
            <h2 className="mb-2 font-mono text-sm font-semibold">
              {w.code} <span className="font-sans font-normal text-neutral-400">â€” {w.name} ({whItems.length} item)</span>
            </h2>
            <Table>
              <thead>
                <tr><Th>Item</Th><Th>Unit</Th><Th>Saldo</Th></tr>
              </thead>
              <tbody>
                {whItems.map((i) => (
                  <tr key={i.id}>
                    <Td className="font-medium">{itemName(i)}</Td>
                    <Td>{i.unit}</Td>
                    <Td>
                      {i.unit === "kg"
                        ? formatKg(Number(i.quantity))
                        : `${Number(i.quantity)} ${i.unit}`}
                    </Td>
                  </tr>
                ))}
                {whItems.length === 0 ? <EmptyRow colSpan={3} text="Kosong." /> : null}
              </tbody>
            </Table>
          </section>
        );
      })}

      <section>
        <h2 className="mb-2 text-sm font-semibold">Mutasi Terakhir (50)</h2>
        <Table>
          <thead>
            <tr>
              <Th>Waktu</Th><Th>Gudang</Th><Th>Item</Th><Th>Jenis</Th><Th>Muat/Keluar</Th><Th>Catatan</Th>
            </tr>
          </thead>
          <tbody>
            {movements.map((m) => {
              const item = items.find((i) => i.id === m.itemId);
              const qty = Number(m.quantity);
              return (
                <tr key={m.id}>
                  <Td>{formatDateTimeWIB(m.createdAt)}</Td>
                  <Td className="font-mono text-xs">{whName.get(m.warehouseId) ?? "â€”"}</Td>
                  <Td>{item ? itemName(item) : m.itemId.slice(0, 8)}</Td>
                  <Td><Badge tone="neutral">{m.refType}</Badge></Td>
                  <Td className={qty >= 0 ? "text-blue-700" : "text-red-600"}>
                    {qty >= 0 ? "+" : ""}{formatKg(qty)}
                  </Td>
                  <Td className="max-w-[240px] text-xs text-neutral-500">{m.note ?? "â€”"}</Td>
                </tr>
              );
            })}
            {movements.length === 0 ? <EmptyRow colSpan={6} text="Belum ada mutasi." /> : null}
          </tbody>
        </Table>
      </section>
    </div>
  );
}

