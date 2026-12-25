/**
 * Smoke test Fase 2 (service flow end-to-end):
 *  1. Intake bahan WH-RAW → 2. Sortasi (WH-SORT + residu) → 3. Setoran
 *  4. Batch produksi (rendemen + consumables + WH-FG) → 5. Surat jalan
 *  (kapasitas + ekspedisi/kg) → 6. Rekonsiliasi → 7. Faktur → 8. Pembayaran
 *  9. Pengeluaran → 10. Stock opname → 11. Posisi kas → 12. PnL → 13. Kapasitas mesin
 * Jalankan: npx tsx --conditions react-server scripts/smoke-fase2.ts
 */
import { db } from "../prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { createDeposit } from "../lib/services/deposit";
import { intakeRawStock, sortStock, ensureInventoryItem, runStockOpname, WAREHOUSES, getWarehouseOverview } from "../lib/services/inventory";
import { createBatch, completeBatch, getMachineCapacityReport } from "../lib/services/production";
import { createShipment, reconcileShipment, createInvoice, recordPayment } from "../lib/services/sales";
import { getCashPosition, getPnl } from "../lib/services/finance";

async function main() {
  const budi = await db.orm.public.User.where({ phone: "081234567890" }).include("profile").first();
  const admin = await db.orm.public.User.where({ phone: "081100000000" }).first();
  if (!budi?.profile) throw new Error("Nasabah seed tidak ditemukan — jalankan db:seed.");
  if (!admin) throw new Error("Admin seed tidak ditemukan.");

  // Kategori SORTED non-residu yang punya varian Flakes
  const sorted = await db.orm.public.PlasticCategory
    .where((c) => c.stage.eq("SORTED"))
    .orderBy((c) => c.sortOrder.asc())
    .all();
  const cat = sorted.find((c) => c.polymerCode !== "RESIDU");
  if (!cat) throw new Error("Kategori SORTED tidak ditemukan.");
  const flake = await db.orm.public.PlasticCategory
    .where((c) =>
      and(
        c.stage.eq("FLAKES"),
        c.polymerCode.eq(cat.polymerCode),
        cat.color ? c.color.eq(cat.color) : c.color.isNull(),
      ),
    )
    .first();
  if (!flake) throw new Error(`Varian Flakes ${cat.name} tidak ditemukan — jalankan db:seed ulang.`);

  // ---- 1. Intake bahan baku 10 kg (WH-RAW) ----
  const rawItem = await intakeRawStock({ categoryId: cat.id, weightKg: 10, note: "Smoke fase2", userId: admin.id });

  // Saldo WH-SORT sebelum sortasi (bisa sudah terisi dari smoke sebelumnya)
  const beforeItem = await ensureInventoryItem({ warehouseCode: WAREHOUSES.SORT, categoryId: cat.id });
  const beforeBal = Number(beforeItem.quantity);

  // ---- 2. Sortasi: 8 kg terpilah + 2 kg residu ----
  const { sortedItem } = await sortStock({
    rawItemId: rawItem.id,
    sortedWeightKg: 8,
    residueWeightKg: 2,
    userId: admin.id,
  });

  // ---- 3. Setoran 5 kg (masuk WH-SORT juga) ----
  const dep = await createDeposit({
    nasabahUserId: budi.id,
    adminId: admin.id,
    items: [{ categoryId: cat.id, weightKg: 5 }],
  });
  const expectedSort = beforeBal + 8 + 5;
  // Ambil ulang saldo (objek hasil service adalah snapshot sebelum mutasi)
  const sortAfter = await db.orm.public.InventoryItem.where({ id: sortedItem.id }).first();
  const sortBalance = Number(sortAfter?.quantity ?? 0);
  console.log(`1–3) Intake+sortasi OK. Saldo WH-SORT ${cat.name}: ${sortBalance} kg (harus ${expectedSort}). Setoran ${dep.trxNo} = ${dep.totalAmount}`);

  // ---- 4. Batch produksi: input 8 → output 6 + consumables ----
  const machine = await db.orm.public.Machine.where({ modelName: "MB MC10 inch Plus" }).first();
  const batch = await createBatch({
    sourceCategoryId: cat.id,
    machineId: machine?.id ?? null,
    operatorName: "Smoke Test",
    startedAt: new Date(),
    inputWeightKg: 8,
    adminId: admin.id,
  });
  const done = await completeBatch({
    batchId: batch.id,
    endedAt: new Date(),
    outputWeightKg: 6,
    residueWeightKg: 1,
    consumables: [
      { kind: "CHEMICAL", label: "Caustic", quantity: 1, unit: "kg", cost: 12000 },
      { kind: "ENERGY", label: "Solar", quantity: 5, unit: "L", cost: 15000 },
    ],
    adminId: admin.id,
  });
  console.log(`4) Batch ${batch.batchNo}: rendemen ${done.yieldPct}% (6/8 = 75%), biaya consumables ${done.consumableCost}`);

  const fgWh = await db.orm.public.Warehouse.where({ code: WAREHOUSES.FG }).first();
  const fgItem = fgWh
    ? await db.orm.public.InventoryItem
        .where((i) => and(i.warehouseId.eq(fgWh.id), i.categoryId.eq(flake.id)))
        .first()
    : null;
  console.log(`   Stok WH-FG ${flake.name}: ${fgItem?.quantity ?? "?"} kg (harus 6)`);

  // ---- 5. Surat jalan (ekspedisi 4000 / 4 kg = 1000/kg) ----
  const offtaker = await db.orm.public.Offtaker.where({ name: "PT. Majestic Buana Group" }).first();
  if (!offtaker || !fgItem) throw new Error("Offtaker/lot FG tidak ditemukan.");
  const ship = await createShipment({
    offtakerId: offtaker.id,
    items: [{ inventoryItemId: fgItem.id, bags: 3, netWeightKg: 4 }],
    freightCost: 4000,
    adminId: admin.id,
  });
  console.log(`5) SJ ${ship.sjNo}: kirim ${ship.sentWeightKg} kg · ekspedisi ${ship.freightPerKg}/kg (4000÷4 = 1000)`);

  // ---- 6–8. Rekonsiliasi → faktur → pembayaran ----
  await reconcileShipment({ shipmentId: ship.id, receivedWeightKg: 4, qcDeduction: 0, status: "RECONCILED", adminId: admin.id });
  const inv = await createInvoice({ shipmentId: ship.id, adminId: admin.id });
  const pay = await recordPayment({ invoiceId: inv.id, amount: Number(inv.totalAmount), method: "TRANSFER", adminId: admin.id });
  console.log(`6–8) Faktur ${inv.invNo}: total ${inv.totalAmount} · lunas=${pay.fullyPaid}`);

  // ---- 9. Pengeluaran tenaga kerja ----
  await db.orm.public.CashExpense.create({
    date: new Date(),
    expenseType: "LABOR",
    amount: "100000",
    notes: "Smoke fase2: upah operator",
    createdById: admin.id,
  });

  // ---- 10. Stock opname WH-FG (+0.5) ----
  const fgCurrent = await db.orm.public.InventoryItem.where({ id: fgItem.id }).first();
  const ov = await runStockOpname({
    warehouseCode: WAREHOUSES.FG,
    rows: [{ itemId: fgItem.id, physicalQty: Number(fgCurrent?.quantity ?? 0) + 0.5 }],
    notes: "Smoke fase2",
    userId: admin.id,
  });
  console.log(`10) Opname ${ov.opnameNo} OK (adjustment +0.5 kg)`);

  // ---- 11. Posisi kas ----
  const cash = await getCashPosition();
  const kasCocok = Math.abs(cash.cash - (cash.inflow - cash.expenseOut - cash.withdrawOut)) < 0.005;
  console.log(`11) Kas: masuk ${cash.inflow} − expense ${cash.expenseOut} − pencairan ${cash.withdrawOut} = ${cash.cash} (rumus OK: ${kasCocok}) · liabilitas ${cash.liabilities}`);

  // ---- 12. PnL bulan ini ----
  const now = new Date();
  const pnl = await getPnl({ from: new Date(now.getFullYear(), now.getMonth(), 1), to: now });
  console.log(`12) PnL bulan ini: pendapatan ${pnl.revenue} · bahan ${pnl.rawCost} · expense ${pnl.totalExpenses} · margin ${pnl.margin} · margin/kg ${pnl.marginPerKg ?? "—"}`);
  console.log(`    Produksi: ${pnl.production.outputKg} kg dari ${pnl.production.batchCount} batch (rendemen ${pnl.production.avgYieldPct ?? "—"}%)`);

  // ---- 13. Monitor kapasitas mesin ----
  const cap = await getMachineCapacityReport();
  console.log("13) Kapasitas mesin hari ini: " + cap.map((c) => `${c.modelName}=${c.todayOutputKg}kg(${c.status})`).join(", "));

  // ---- Sanity assertions ----
  const ovw = await getWarehouseOverview();
  const fgTotal = ovw.perWarehouse.find((w) => w.code === WAREHOUSES.FG)?.totalKg ?? 0;
  const problems: string[] = [];
  if (Math.abs(sortBalance - expectedSort) > 0.005) problems.push(`WH-SORT ${sortBalance} ≠ ${expectedSort}`);
  if (Math.abs(done.yieldPct - 75) > 0.005) problems.push(`yield ${done.yieldPct} ≠ 75`);
  if (ship.freightPerKg !== "1000.00") problems.push(`freightPerKg ${ship.freightPerKg} ≠ 1000.00`);
  if (!pay.fullyPaid) problems.push("pembayaran tidak lunas");
  if (!kasCocok) problems.push("rumus kas tidak cocok");
  if (fgTotal <= 0) problems.push("stok WH-FG kosong");

  if (problems.length) {
    console.error("\nMASALAH:", problems.join(" | "));
    process.exitCode = 1;
  } else {
    console.log("\nSMOKE FASE 2 LULUS ✔");
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.close();
  });