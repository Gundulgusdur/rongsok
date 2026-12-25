import "server-only";
import { db } from "@/prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { nextTrxNoInTx } from "@/lib/trx-no";
import { recordAudit } from "@/lib/audit";
import { fmt2 } from "./deposit";
import { ensureInventoryItem, addMovement, WAREHOUSES } from "./inventory";

type ConsumableInput = {
  kind: "CHEMICAL" | "ENERGY" | "WATER";
  itemId?: string | null;
  label?: string | null;
  quantity: number | string;
  unit: string;
  cost?: number | string;
};

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Perintah kerja produksi (FR-D1): batch pengolahan satu jenis & satu warna
 * (no-mix rule — dijamin struktur: sourceCategoryId tunggal, FR-B3).
 * Validasi stok WH-SORT terhadap berat masuk.
 */
export async function createBatch(params: {
  sourceCategoryId: string;
  machineId?: string | null;
  operatorName: string;
  shift?: string;
  startedAt: Date;
  inputWeightKg: number | string;
  notes?: string;
  adminId?: string;
  branchId?: string | null;
}) {
  const input = round2(Number(params.inputWeightKg));
  if (!Number.isFinite(input) || input <= 0) throw new Error("Berat bahan baku masuk tidak valid.");
  if (!params.operatorName?.trim()) throw new Error("Operator wajib diisi.");

  return db.transaction(async (tx) => {
    const source = await tx.orm.public.PlasticCategory
      .where({ id: params.sourceCategoryId })
      .first();
    if (!source) throw new Error("Kategori sumber tidak ditemukan.");
    if (source.stage !== "SORTED") {
      throw new Error("Sumber bahan harus kategori tahap SORTED (terpilah).");
    }

    // Cek stok WH-SORT (no-mix: satu kategori saja)
    const sortWh = await tx.orm.public.Warehouse.where({ code: WAREHOUSES.SORT }).first();
    const stockItem = sortWh
      ? await tx.orm.public.InventoryItem
          .where((i) => and(i.categoryId.eq(source.id), i.warehouseId.eq(sortWh.id)))
          .first()
      : null;
    const available = stockItem ? Number(stockItem.quantity) : 0;
    if (input > available + 0.005) {
      throw new Error(
        `Stok ${source.name} di WH-SORT hanya ${fmt2(available)} kg (butuh ${fmt2(input)} kg).`,
      );
    }

    const batchNo = await nextTrxNoInTx(tx, "PRD");
    const batch = await tx.orm.public.ProductionBatch.create({
      batchNo,
      machineId: params.machineId ?? null,
      sourceCategoryId: source.id,
      inputWeightKg: fmt2(input),
      outputWeightKg: "0",
      residueWeightKg: "0",
      yieldPct: "0",
      operatorName: params.operatorName.trim(),
      shift: params.shift?.trim() || null,
      startedAt: params.startedAt,
      endedAt: null,
      notes: params.notes?.trim() || null,
      branchId: params.branchId ?? null,
    });

    await recordAudit(
      {
        userId: params.adminId ?? null,
        action: "CREATE",
        tableName: "ProductionBatch",
        recordId: batch.id,
        newValue: { batchNo, source: source.name, inputWeightKg: fmt2(input) },
      },
      tx,
    );
    return batch;
  });
}

/**
 * Selesaikan batch (FR-D2): output, residu, rendemen otomatis;
 * mutasi WH-SORT − input, WH-FG + output (varian Flakes se-jenis & se-warna);
 * consumables → BatchConsumable + CashExpense (FR-D3).
 */
export async function completeBatch(params: {
  batchId: string;
  endedAt: Date;
  outputWeightKg: number | string;
  residueWeightKg: number | string;
  consumables?: ConsumableInput[];
  adminId?: string;
}) {
  const output = round2(Number(params.outputWeightKg));
  const residue = round2(Number(params.residueWeightKg));
  if (!Number.isFinite(output) || output < 0) throw new Error("Berat output tidak valid.");
  if (!Number.isFinite(residue) || residue < 0) throw new Error("Berat residu tidak valid.");

  return db.transaction(async (tx) => {
    const batch = await tx.orm.public.ProductionBatch
      .where({ id: params.batchId })
      .forUpdate()
      .first();
    if (!batch) throw new Error("Batch tidak ditemukan.");
    if (batch.endedAt) throw new Error("Batch sudah selesai.");

    const input = Number(batch.inputWeightKg);
    const yieldPct = input > 0 ? round2((output / input) * 100) : 0;

    // Varian FLAKES se-jenis & se-warna (FR-B3 no-mix → output satu kategori)
    const source = await tx.orm.public.PlasticCategory
      .where({ id: batch.sourceCategoryId })
      .first();
    if (!source) throw new Error("Kategori sumber tidak ditemukan.");
    const flake = await tx.orm.public.PlasticCategory
      .where((c) =>
        and(
          c.stage.eq("FLAKES"),
          c.polymerCode.eq(source.polymerCode),
          source.color ? c.color.eq(source.color) : c.color.isNull(),
        ),
      )
      .first();
    if (!flake) {
      throw new Error(
        `Kategori Flakes untuk ${source.polymerCode}${source.color ? " " + source.color : ""} belum ada — tambah di Master Data.`,
      );
    }

    // Mutasi stok: SORT − input, FG + output
    const sortWh = await tx.orm.public.Warehouse.where({ code: WAREHOUSES.SORT }).first();
    const fgWh = await tx.orm.public.Warehouse.where({ code: WAREHOUSES.FG }).first();
    if (sortWh && fgWh) {
      const sortItem = await tx.orm.public.InventoryItem
        .where((i) => and(i.categoryId.eq(source.id), i.warehouseId.eq(sortWh.id)))
        .forUpdate()
        .first();
      if (sortItem) {
        await addMovement(
          { itemId: sortItem.id, refType: "PRODUCTION", refId: batch.id, quantity: -input, userId: params.adminId },
          tx,
        );
      }
      const fgItem = await ensureInventoryItem(
        { warehouseCode: WAREHOUSES.FG, categoryId: flake.id },
        tx,
      );
      await addMovement(
        { itemId: fgItem.id, refType: "PRODUCTION", refId: batch.id, quantity: output, userId: params.adminId },
        tx,
      );
    }

    // Consumables & energi (FR-D3) → BatchConsumable + CashExpense
    let consumableCost = 0;
    for (const c of params.consumables ?? []) {
      const qty = Number(c.quantity);
      if (!Number.isFinite(qty) || qty <= 0) continue;
      const cost = Number(c.cost ?? 0);
      await tx.orm.public.BatchConsumable.create({
        batchId: batch.id,
        kind: c.kind,
        itemId: c.itemId ?? null,
        label: c.label?.trim() || null,
        quantity: fmt2(qty),
        unit: c.unit,
        cost: cost > 0 ? fmt2(cost) : null,
      });
      if (c.itemId) {
        try {
          const supItem = await ensureInventoryItem(
            { warehouseCode: WAREHOUSES.SUP, consumableId: c.itemId },
            tx,
          );
          await addMovement(
            { itemId: supItem.id, refType: "PRODUCTION", refId: batch.id, quantity: -qty, userId: params.adminId },
            tx,
          );
        } catch {
          // consumable belum terdaftar di WH-SUP — lempaskan
        }
      }
      if (cost > 0) {
        consumableCost += cost * qty;
        await tx.orm.public.CashExpense.create({
          date: params.endedAt,
          expenseType: c.kind === "ENERGY" ? "ENERGY" : "CONSUMABLE",
          amount: fmt2(cost * qty),
          refBatchId: batch.id,
          notes: `Batch ${batch.batchNo}: ${c.label ?? c.itemId ?? c.kind} ${fmt2(qty)} ${c.unit}`,
          createdById: params.adminId ?? null,
        });
      }
    }

    await tx.orm.public.ProductionBatch
      .where({ id: batch.id })
      .updateFirst({
        endedAt: params.endedAt,
        outputWeightKg: fmt2(output),
        residueWeightKg: fmt2(residue),
        yieldPct: fmt2(yieldPct),
        outputCategoryId: flake.id,
      });

    await recordAudit(
      {
        userId: params.adminId ?? null,
        action: "UPDATE",
        tableName: "ProductionBatch",
        recordId: batch.id,
        oldValue: { endedAt: null },
        newValue: {
          batchNo: batch.batchNo,
          output: fmt2(output),
          residue: fmt2(residue),
          yieldPct: fmt2(yieldPct),
          consumableCost: fmt2(consumableCost),
        },
      },
      tx,
    );

    return { batchId: batch.id, yieldPct, consumableCost, flakeName: flake.name };
  });
}

/**
 * Monitor kapasitas mesin (FR-D4): output selesai per mesin hari ini
 * dibandingkan rentang kapasitas standar (kg/8 jam).
 */
export async function getMachineCapacityReport() {
  const machines = await db.orm.public.Machine.all();
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const batches = await db.orm.public.ProductionBatch
    .where((b) => and(b.endedAt.isNotNull(), b.startedAt.gte(startOfDay)))
    .all();

  return machines.map((m) => {
    const machineBatches = batches.filter((b) => b.machineId === m.id);
    const todayOutput = machineBatches.reduce((s, b) => s + Number(b.outputWeightKg), 0);
    const min = Number(m.capacityMinKg);
    const max = Number(m.capacityMaxKg);
    const status = todayOutput === 0 ? "IDLE" : todayOutput < min ? "BELOW_RANGE" : "OK";
    return {
      machineId: m.id,
      modelName: m.modelName,
      capacityMinKg: min,
      capacityMaxKg: max,
      todayOutputKg: round2(todayOutput),
      batchCount: machineBatches.length,
      status,
    };
  });
}