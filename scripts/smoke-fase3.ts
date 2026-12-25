/**
 * Smoke test Fase 3:
 *  1. Cabang (multi-unit) → 2. Pengemasan lot karung WH-FG
 *  3. Log perawatan mesin + biaya → 4. Checklist onboarding
 *  5. Notifikasi broadcast "harga berubah" (WA gateway no-op tanpa env)
 * Jalankan: npx tsx --conditions react-server scripts/smoke-fase3.ts
 */
import { db } from "../prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { bagFlakes, WAREHOUSES } from "../lib/services/inventory";
import { setPrice } from "../lib/services/pricing";

async function main() {
  const admin = await db.orm.public.User.where({ phone: "081100000000" }).first();
  const problems: string[] = [];

  // ---- 1. Cabang ----
  let branch = await db.orm.public.Branch.where({ code: "BS02" }).first();
  if (!branch) {
    branch = await db.orm.public.Branch.create({
      code: "BS02",
      name: "Unit Bekasi (Smoke)",
      address: "Bekasi",
    });
  }
  console.log(`1) Cabang: ${branch.code} — ${branch.name}`);

  // ---- 2. Pengemasan lot dari curahan WH-FG (butuh smoke:fase2) ----
  const flakeCat = await db.orm.public.PlasticCategory
    .where({ name: "PET Bening (Botol Air Kemasan) (Flakes)" })
    .first();
  const fgWh = await db.orm.public.Warehouse.where({ code: WAREHOUSES.FG }).first();
  if (!flakeCat || !fgWh) throw new Error("Kategori flakes / WH-FG tidak ditemukan — jalankan db:seed & smoke:fase2.");
  const bulk = await db.orm.public.InventoryItem
    .where((i) => and(i.warehouseId.eq(fgWh.id), i.categoryId.eq(flakeCat.id), i.lotNo.isNull()))
    .first();
  if (!bulk || Number(bulk.quantity) <= 0) {
    throw new Error("Curahan WH-FG kosong — jalankan smoke:fase2 dulu.");
  }

  const before = Number(bulk.quantity);
  const lot = await bagFlakes({
    bulkItemId: bulk.id,
    lotNo: "PETB-SMOKE-01",
    quantity: 2,
    userId: admin?.id,
  });
  const bulkAfter = await db.orm.public.InventoryItem.where({ id: bulk.id }).first();
  const lotAfter = await db.orm.public.InventoryItem.where({ id: lot.id }).first();
  console.log(`2) Lot PETB-SMOKE-01: curahan ${before} → ${bulkAfter?.quantity}; saldo lot ${lotAfter?.quantity}`);
  if (Math.abs(Number(bulkAfter?.quantity) - (before - 2)) > 0.005) problems.push("curahan tidak berkurang tepat 2 kg");
  if (Math.abs(Number(lotAfter?.quantity) - 2) > 0.005) problems.push(`saldo lot ${lotAfter?.quantity} ≠ 2`);

  // ---- 3. Log perawatan mesin + biaya ----
  const machine = await db.orm.public.Machine.where({ modelName: "MB MC10 inch Plus" }).first();
  if (!machine) throw new Error("Mesin seed tidak ditemukan.");
  await db.orm.public.MaintenanceLog.create({
    machineId: machine.id,
    logDate: new Date(),
    type: "SHARPENING",
    description: "Smoke fase3: pengasahan pisau",
    cost: "50000",
    sparepartUsed: "Pisau 1 pcs",
  });
  await db.orm.public.CashExpense.create({
    date: new Date(),
    expenseType: "SPAREPART",
    amount: "50000",
    notes: "Smoke fase3: pengasahan pisau",
    createdById: admin?.id,
  });
  console.log(`3) Log perawatan ${machine.modelName} + biaya Rp 50.000 OK`);

  // ---- 4. Checklist onboarding ----
  const firstItem = await db.orm.public.OnboardingChecklistItem
    .orderBy((c) => c.sortKey.asc())
    .first();
  if (!firstItem) throw new Error("Checklist onboarding kosong — jalankan db:seed.");
  await db.orm.public.OnboardingChecklistItem
    .where({ id: firstItem.id })
    .updateFirst({ isDone: true, dueDate: new Date() });
  console.log(`4) Checklist #1 "${firstItem.label}" → selesai ✔`);

  // ---- 5. Notifikasi broadcast harga ----
  const petBening = await db.orm.public.PlasticCategory
    .where({ name: "PET Bening (Botol Air Kemasan)" })
    .first();
  if (!petBening) throw new Error("Kategori seed tidak ditemukan.");
  await setPrice({
    categoryId: petBening.id,
    buyPricePerKg: "3600",
    sellPricePerKg: "5600",
    note: "Smoke fase3",
    userId: admin?.id,
  });
  const notif = await db.orm.public.Notification
    .where((n) => and(n.type.eq("PRICE_CHANGED"), n.userId.isNull()))
    .orderBy((n) => n.createdAt.desc())
    .first();
  console.log(`5) Notifikasi broadcast: ${notif?.title ?? "(tidak ada)"} — ${notif?.body ?? ""}`);
  if (!notif) problems.push("notifikasi PRICE_CHANGED tidak dibuat");

  if (problems.length) {
    console.error("\nMASALAH:", problems.join(" | "));
    process.exitCode = 1;
  } else {
    console.log("\nSMOKE FASE 3 LULUS ✔");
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