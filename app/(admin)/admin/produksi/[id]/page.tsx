import Link from "next/link";
import { notFound } from "next/navigation";
import { isUuid } from "@/lib/uuid";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { formatKg, formatIDR, formatDateTimeWIB } from "@/lib/format";
import { PageHeader, Card, Badge, Table, Th, Td, SecondaryButton } from "@/components/ui";
import { CompleteBatchForm } from "./complete-form";

export const metadata = { title: "Detail Batch" };

export default async function ProduksiDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("produksi");
  const { id } = await params;
  if (!isUuid(id)) notFound(); // slug non-uuid → 404, bukan error uuid

  const batch = await db.orm.public.ProductionBatch.where({ id }).first();
  if (!batch) notFound();

  const [source, output, machine, consumableRows, movements, consumables] = await Promise.all([
    db.orm.public.PlasticCategory.where({ id: batch.sourceCategoryId }).first(),
    batch.outputCategoryId
      ? db.orm.public.PlasticCategory.where({ id: batch.outputCategoryId }).first()
      : Promise.resolve(null),
    batch.machineId
      ? db.orm.public.Machine.where({ id: batch.machineId }).first()
      : Promise.resolve(null),
    db.orm.public.BatchConsumable.where({ batchId: id }).all(),
    db.orm.public.InventoryMovement
      .where((m) => and(m.refType.eq("PRODUCTION"), m.refId.eq(id)))
      .all(),
    db.orm.public.ConsumableItem.all(),
  ]);

  const consItemMap = new Map(consumables.map((c) => [c.id, c]));

  // Nama item untuk mutasi stok
  const movementItemIds = [...new Set(movements.map((m) => m.itemId))];
  const movementItems = movementItemIds.length
    ? await db.orm.public.InventoryItem
        .where((i) => i.id.in(movementItemIds))
        .include("category")
        .all()
    : [];
  const movementItemMap = new Map(movementItems.map((i) => [i.id, i]));

  return (
    <div className="space-y-4">
      <PageHeader
        title={`Batch ${batch.batchNo}`}
        description={`${source?.name ?? "?"} · ${machine?.modelName ?? "tanpa mesin"}${batch.shift ? ` · shift ${batch.shift}` : ""}`}
        action={
          <Link href="/admin/produksi">
            <SecondaryButton>← Daftar Produksi</SecondaryButton>
          </Link>
        }
      />

      <Card>
        <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-4">
          <div><p className="text-neutral-400">Operator</p><p className="font-medium">{batch.operatorName}</p></div>
          <div><p className="text-neutral-400">Mulai</p><p className="font-medium">{formatDateTimeWIB(batch.startedAt)}</p></div>
          <div><p className="text-neutral-400">Selesai</p><p className="font-medium">{batch.endedAt ? formatDateTimeWIB(batch.endedAt) : <Badge tone="amber">Berjalan</Badge>}</p></div>
          <div><p className="text-neutral-400">Bahan masuk</p><p className="font-medium">{formatKg(Number(batch.inputWeightKg))}</p></div>
        </div>
        {batch.notes ? <p className="mt-2 text-xs text-neutral-500">Catatan: {batch.notes}</p> : null}

        {batch.endedAt ? (
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg bg-emerald-50 px-3 py-2 text-sm">
              <p className="text-[11px] text-emerald-600">Output (cacahan kering)</p>
              <p className="font-semibold text-emerald-800">{formatKg(Number(batch.outputWeightKg))}</p>
              <p className="text-[10px] text-emerald-600">→ {output?.name ?? "(wh-fg)"}</p>
            </div>
            <div className="rounded-lg bg-neutral-100 px-3 py-2 text-sm">
              <p className="text-[11px] text-neutral-500">Residu</p>
              <p className="font-semibold">{formatKg(Number(batch.residueWeightKg))}</p>
            </div>
            <div className="rounded-lg bg-blue-50 px-3 py-2 text-sm">
              <p className="text-[11px] text-blue-600">Rendemen</p>
              <p className="font-semibold text-blue-800">{Number(batch.yieldPct).toFixed(2)}%</p>
            </div>
            <div className="rounded-lg bg-amber-50 px-3 py-2 text-sm">
              <p className="text-[11px] text-amber-600">Biaya consumables</p>
              <p className="font-semibold text-amber-800">
                {formatIDR(consumableRows.reduce((s, c) => s + Number(c.cost ?? 0) * Number(c.quantity), 0))}
              </p>
            </div>
          </div>
        ) : (
          <div className="mt-4">
            <CompleteBatchForm
              batchId={batch.id}
              inputWeightKg={Number(batch.inputWeightKg)}
              consumables={consumables.map((c) => ({ id: c.id, name: c.name, unit: c.unit }))}
            />
          </div>
        )}
      </Card>

      {consumableRows.length > 0 ? (
        <section>
          <h2 className="mb-2 text-sm font-semibold">Konsumsi Bahan &amp; Energi</h2>
          <Table>
            <thead>
              <tr><Th>Jenis</Th><Th>Barang / Label</Th><Th>Qty</Th><Th>Biaya</Th></tr>
            </thead>
            <tbody>
              {consumableRows.map((c) => (
                <tr key={c.id}>
                  <Td><Badge tone="neutral">{c.kind}</Badge></Td>
                  <Td>{consItemMap.get(c.itemId ?? "")?.name ?? c.label ?? "—"}</Td>
                  <Td>{Number(c.quantity)} {c.unit}</Td>
                  <Td>{c.cost ? `${formatIDR(Number(c.cost))}/${c.unit} = ${formatIDR(Number(c.cost) * Number(c.quantity))}` : "—"}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </section>
      ) : null}

      {movements.length > 0 ? (
        <section>
          <h2 className="mb-2 text-sm font-semibold">Mutasi Stok dari Batch ini</h2>
          <Table>
            <thead>
              <tr><Th>Item</Th><Th>Muat/Keluar</Th></tr>
            </thead>
            <tbody>
              {movements.map((m) => {
                const item = movementItemMap.get(m.itemId);
                const qty = Number(m.quantity);
                return (
                  <tr key={m.id}>
                    <Td>{item?.category?.name ?? item?.id.slice(0, 8) ?? "?"}</Td>
                    <Td className={qty >= 0 ? "text-emerald-700" : "text-red-600"}>
                      {qty >= 0 ? "+" : ""}{formatKg(qty)}
                    </Td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </section>
      ) : null}
    </div>
  );
}