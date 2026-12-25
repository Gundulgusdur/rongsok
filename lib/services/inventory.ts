import "server-only";
import { db } from "@/prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { recordAudit } from "@/lib/audit";
import { fmt2 } from "@/lib/services/deposit";

type DbClient = typeof db;
type TxClient = Parameters<Parameters<DbClient["transaction"]>[0]>[0];
type Client = DbClient | TxClient;

export const MovementRefTypes = [
  "DEPOSIT",
  "SORTASI",
  "PRODUCTION",
  "SHIPMENT",
  "ADJUSTMENT",
  "PURCHASE",
  "OPENING",
] as const;
export type MovementRefType = (typeof MovementRefTypes)[number];

export const WAREHOUSES = {
  RAW: "WH-RAW",
  SORT: "WH-SORT",
  FG: "WH-FG",
  SUP: "WH-SUP",
} as const;

export async function getWarehouse(code: string, client: Client = db) {
  const wh = await client.orm.public.Warehouse.where({ code }).first();
  if (!wh) throw new Error(`Gudang ${code} tidak ditemukan — jalankan db:seed.`);
  return wh;
}

/**
 * Ambil/buat item inventori (warehouse × kategori × consumable × lot).
 * NULL pada kolom unique diperlakukan eksplisit lewat isNull()eq.
 */
export async function ensureInventoryItem(
  params: {
    warehouseCode: string;
    categoryId?: string | null;
    consumableId?: string | null;
    lotNo?: string | null;
    unit?: string;
  },
  client: Client = db,
) {
  const wh = await getWarehouse(params.warehouseCode, client);

  const existing = await client.orm.public.InventoryItem
    .where((i) =>
      and(
        i.warehouseId.eq(wh.id),
        ...(params.categoryId ? [i.categoryId.eq(params.categoryId)] : [i.categoryId.isNull()]),
        ...(params.consumableId ? [i.consumableId.eq(params.consumableId)] : [i.consumableId.isNull()]),
        ...(params.lotNo ? [i.lotNo.eq(params.lotNo)] : [i.lotNo.isNull()]),
      ),
    )
    .first();
  if (existing) return existing;

  try {
    return await client.orm.public.InventoryItem.create({
      warehouseId: wh.id,
      categoryId: params.categoryId ?? null,
      consumableId: params.consumableId ?? null,
      lotNo: params.lotNo ?? null,
      unit: params.unit ?? "kg",
      quantity: "0",
    });
  } catch {
    // race (unique) — ambil ulang
    const again = await client.orm.public.InventoryItem
      .where((i) =>
        and(
          i.warehouseId.eq(wh.id),
          ...(params.categoryId ? [i.categoryId.eq(params.categoryId)] : [i.categoryId.isNull()]),
          ...(params.consumableId ? [i.consumableId.eq(params.consumableId)] : [i.consumableId.isNull()]),
          ...(params.lotNo ? [i.lotNo.eq(params.lotNo)] : [i.lotNo.isNull()]),
        ),
      )
      .first();
    if (!again) throw new Error("Gagal membuat item inventori.");
    return again;
  }
}

/**
 * Tambah mutasi stok bertanda (+ masuk / − keluar) dan update saldo item.
 * Item dikunci (FOR UPDATE) agar serial per item.
 */
export async function addMovement(
  params: {
    itemId: string;
    refType: MovementRefType;
    refId?: string | null;
    quantity: number | string;
    note?: string | null;
    userId?: string | null;
  },
  client: Client = db,
) {
  const item = await client.orm.public.InventoryItem
    .where({ id: params.itemId })
    .forUpdate()
    .first();
  if (!item) throw new Error("Item inventori tidak ditemukan.");

  const qty = Number(params.quantity);
  await client.orm.public.InventoryMovement.create({
    itemId: item.id,
    warehouseId: item.warehouseId,
    refType: params.refType,
    refId: params.refId ?? null,
    quantity: fmt2(qty),
    note: params.note ?? null,
    createdById: params.userId ?? null,
  });
  await client.orm.public.InventoryItem
    .where({ id: item.id })
    .updateFirst({ quantity: fmt2(Number(item.quantity) + qty) });

  return item;
}

/** Pemasukan bahan ke WH-RAW (pembelian/penjemputan dari kolektor) — FR-E1. */
export async function intakeRawStock(params: {
  categoryId: string;
  weightKg: number | string;
  note?: string;
  userId?: string;
}) {
  const weight = Number(params.weightKg);
  if (!Number.isFinite(weight) || weight <= 0) throw new Error("Berat masuk tidak valid.");
  const item = await ensureInventoryItem({ warehouseCode: WAREHOUSES.RAW, categoryId: params.categoryId });
  await addMovement({
    itemId: item.id,
    refType: "PURCHASE",
    quantity: weight,
    note: params.note ?? null,
    userId: params.userId,
  });
  return item;
}

/**
 * Sortasi: WH-RAW → WH-SORT. Input berat + hasil terpilah + residu.
 * Validasi: sorted + residu ≤ saldo RAW.
 */
export async function sortStock(params: {
  rawItemId: string;
  sortedWeightKg: number | string;
  residueWeightKg: number | string;
  note?: string;
  userId?: string;
}) {
  const sorted = Number(params.sortedWeightKg);
  const residue = Number(params.residueWeightKg);
  if (!Number.isFinite(sorted) || sorted < 0) throw new Error("Berat hasil sortasi tidak valid.");
  if (!Number.isFinite(residue) || residue < 0) throw new Error("Berat residu tidak valid.");

  return db.transaction(async (tx) => {
    const rawItem = await tx.orm.public.InventoryItem
      .where({ id: params.rawItemId })
      .forUpdate()
      .first();
    if (!rawItem) throw new Error("Item bahan baku tidak ditemukan.");
    if (!rawItem.categoryId) throw new Error("Item bahan baku tanpa kategori.");

    const balance = Number(rawItem.quantity);
    if (sorted + residue > balance + 0.005) {
      throw new Error(`Berat keluar (sortasi ${fmt2(sorted)} + residu ${fmt2(residue)}) melebihi stok ${fmt2(balance)} kg.`);
    }

    const totalOut = sorted + residue;
    await addMovement(
      { itemId: rawItem.id, refType: "SORTASI", quantity: -totalOut, note: params.note ?? null, userId: params.userId },
      tx,
    );

    const sortedItem = await ensureInventoryItem(
      { warehouseCode: WAREHOUSES.SORT, categoryId: rawItem.categoryId },
      tx,
    );
    await addMovement(
      { itemId: sortedItem.id, refType: "SORTASI", quantity: sorted, note: params.note ?? null, userId: params.userId },
      tx,
    );

    await recordAudit(
      {
        userId: params.userId ?? null,
        action: "CREATE",
        tableName: "InventoryMovement",
        recordId: sortedItem.id,
        newValue: { sortasi: fmt2(sorted), residu: fmt2(residue), kategori: rawItem.categoryId },
      },
      tx,
    );
    return { sortedItem, totalOut };
  });
}

/** Pemasukan bahan habis pakai / suku cadang ke WH-SUP (+ biaya → CashExpense). */
export async function intakeSupplies(params: {
  consumableId: string;
  quantity: number | string;
  unitCost?: number | string;
  note?: string;
  userId?: string;
}) {
  const qty = Number(params.quantity);
  if (!Number.isFinite(qty) || qty <= 0) throw new Error("Jumlah tidak valid.");
  const cost = Number(params.unitCost ?? 0);

  return db.transaction(async (tx) => {
    const item = await ensureInventoryItem(
      { warehouseCode: WAREHOUSES.SUP, consumableId: params.consumableId, unit: "PCS" },
      tx,
    );
    // unit item mengikuti ConsumableItem (kg/PCS/L) — samakan saat first creation
    const cons = await tx.orm.public.ConsumableItem.where({ id: params.consumableId }).first();
    if (cons && item.unit !== cons.unit && Number(item.quantity) === 0) {
      await tx.orm.public.InventoryItem.where({ id: item.id }).updateFirst({ unit: cons.unit });
    }
    await addMovement(
      { itemId: item.id, refType: "PURCHASE", quantity: qty, note: params.note ?? null, userId: params.userId },
      tx,
    );
    if (cost > 0) {
      await tx.orm.public.CashExpense.create({
        date: new Date(),
        expenseType: "CONSUMABLE",
        amount: fmt2(cost * qty),
        notes: params.note ?? `Stok ${cons?.name ?? item.id} ${fmt2(qty)} ${cons?.unit ?? ""}`,
        createdById: params.userId ?? null,
      });
    }
    return item;
  });
}

/**
 * Stock opname per gudang (FR-E2): baris (item, qty fisik) → selisih dicatat
 * sebagai movement ADJUSTMENT + log item opname. Sekaligus otorisasi admin.
 */
export async function runStockOpname(params: {
  warehouseCode: string;
  rows: Array<{ itemId: string; physicalQty: number | string }>;
  notes?: string;
  userId?: string;
}) {
  return db.transaction(async (tx) => {
    const wh = await getWarehouse(params.warehouseCode, tx);

    // nomor opname via TrxSequence — pakai helper inline (prefix OPM)
    const dateKey = new Intl.DateTimeFormat("en-CA", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      timeZone: "Asia/Jakarta",
    })
      .format(new Date())
      .replaceAll("-", "");
    const seq = await tx.orm.public.TrxSequence
      .where({ prefix: "OPM", dateKey })
      .forUpdate()
      .first();
    let opnameNo: string;
    if (!seq) {
      await tx.orm.public.TrxSequence.create({ prefix: "OPM", dateKey, lastNo: 1 });
      opnameNo = `OPM-${dateKey}-0001`;
    } else {
      const nextNo = seq.lastNo + 1;
      await tx.orm.public.TrxSequence.where({ id: seq.id }).updateFirst({ lastNo: nextNo });
      opnameNo = `OPM-${dateKey}-${String(nextNo).padStart(4, "0")}`;
    }

    const opname = await tx.orm.public.StockOpname.create({
      opnameNo,
      warehouseId: wh.id,
      status: "DONE",
      authorizedById: params.userId ?? null,
      notes: params.notes ?? null,
    });

    for (const row of params.rows) {
      const item = await tx.orm.public.InventoryItem
        .where({ id: row.itemId })
        .forUpdate()
        .first();
      if (!item) continue;
      const systemQty = Number(item.quantity);
      const physicalQty = Number(row.physicalQty);
      if (!Number.isFinite(physicalQty)) continue;
      const diff = physicalQty - systemQty;

      await tx.orm.public.StockOpnameItem.create({
        opnameId: opname.id,
        itemId: item.id,
        systemQty: fmt2(systemQty),
        physicalQty: fmt2(physicalQty),
        diffQty: fmt2(diff),
      });

      if (Math.abs(diff) > 0.004) {
        await addMovement(
          { itemId: item.id, refType: "ADJUSTMENT", refId: opname.id, quantity: diff, note: `Opname ${opnameNo}`, userId: params.userId },
          tx,
        );
      }
    }

    await recordAudit(
      {
        userId: params.userId ?? null,
        action: "OPNAME",
        tableName: "StockOpname",
        recordId: opname.id,
        newValue: { opnameNo, warehouse: params.warehouseCode, rows: params.rows.length },
      },
      tx,
    );
    return opname;
  });
}

/**
 * Pengemasan (FR langkah 4): pindahkan stok WH-FG curahan (tanpa lot)
 * menjadi karung per lot (lotNo) — jenis & warna tetap sama (no-mix).
 */
export async function bagFlakes(params: {
  bulkItemId: string;
  lotNo: string;
  quantity: number | string;
  note?: string;
  userId?: string;
}) {
  const qty = Number(params.quantity);
  if (!Number.isFinite(qty) || qty <= 0) throw new Error("Jumlah pengemasan tidak valid.");
  const lotNo = params.lotNo.trim();
  if (!lotNo) throw new Error("Nomor lot wajib diisi.");

  return db.transaction(async (tx) => {
    const bulk = await tx.orm.public.InventoryItem
      .where({ id: params.bulkItemId })
      .forUpdate()
      .first();
    if (!bulk || !bulk.categoryId) {
      throw new Error("Item curahan tidak valid — harus item WH-FG per kategori (tanpa lot).");
    }
    if (qty > Number(bulk.quantity) + 0.005) {
      throw new Error(`Stok curahan hanya ${fmt2(Number(bulk.quantity))} kg.`);
    }

    const lotItem = await ensureInventoryItem(
      { warehouseCode: WAREHOUSES.FG, categoryId: bulk.categoryId, lotNo },
      tx,
    );

    await addMovement(
      { itemId: bulk.id, refType: "PRODUCTION", quantity: -qty, note: `Pengemasan → lot ${lotNo}`, userId: params.userId },
      tx,
    );
    await addMovement(
      { itemId: lotItem.id, refType: "PRODUCTION", quantity: qty, note: `Pengemasan dari curahan${params.note ? ` — ${params.note}` : ""}`, userId: params.userId },
      tx,
    );

    await recordAudit(
      {
        userId: params.userId ?? null,
        action: "CREATE",
        tableName: "InventoryItem",
        recordId: lotItem.id,
        newValue: { lotNo, quantity: fmt2(qty), fromBulk: bulk.id },
      },
      tx,
    );
    return lotItem;
  });
}

/** Ringkasan per gudang + low stock alert (FR-E3). */
export async function getWarehouseOverview() {
  const warehouses = await db.orm.public.Warehouse.all();
  const items = await db.orm.public.InventoryItem
    .where((i) => i.isActive.eq(true))
    .include("category")
    .include("consumable")
    .all();

  const perWarehouse = warehouses.map((w) => {
    const whItems = items.filter((i) => i.warehouseId === w.id);
    const totalKg = whItems.reduce((s, i) => s + Number(i.quantity), 0);
    return { code: w.code, name: w.name, itemCount: whItems.length, totalKg };
  });

  const lowStock = items
    .filter((i) => i.consumable && Number(i.quantity) < Number(i.consumable.minStock))
    .map((i) => ({
      id: i.id,
      name: i.consumable!.name,
      unit: i.unit,
      quantity: Number(i.quantity),
      minStock: Number(i.consumable!.minStock),
    }));

  return { perWarehouse, lowStock };
}