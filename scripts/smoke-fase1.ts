/**
 * Smoke test Fase 1 (service flow end-to-end terhadap DB dev):
 *  1. Setoran multi-item (2 kategori + diskon kondisi) → saldo naik
 *  2. Penarikan: ajukan → proses → selesaikan → saldo turun
 *  3. Koreksi setoran (reversal + transaksi baru)
 *  4. Konsistensi ledger vs saldo profil
 * Jalankan: npx tsx scripts/smoke-fase1.ts
 */
import { db } from "../prisma/db";
import { createDeposit, reverseDeposit } from "../lib/services/deposit";
import { requestWithdrawal, setWithdrawalStatus } from "../lib/services/withdrawal";

async function main() {
  const budi = await db.orm.public.User.where({ phone: "081234567890" }).include("profile").first();
  if (!budi?.profile) throw new Error("Nasabah seed (081234567890) tidak ditemukan — jalankan db:seed dulu.");
  const admin = await db.orm.public.User.where({ phone: "081100000000" }).first();

  const cats = await db.orm.public.PlasticCategory
    .where((c) => c.stage.eq("SORTED"))
    .limit(2)
    .all();
  if (cats.length < 2) throw new Error("Kategori seed kurang dari 2.");

  const saldoAwal = Number(budi.profile.balance);

  // ---- 1. Setoran multi-item ----
  const dep = await createDeposit({
    nasabahUserId: budi.id,
    adminId: admin?.id,
    items: [
      { categoryId: cats[0].id, weightKg: 4.5 },
      { categoryId: cats[1].id, weightKg: 2, discountPct: 10, conditionNote: "label menempel" },
    ],
  });
  const afterDeposit = await db.orm.public.NasabahProfile.where({ userId: budi.id }).first();
  console.log(`1) Setoran ${dep.trxNo}: ${dep.totalWeightKg} kg = ${dep.totalAmount}`);
  console.log(`   Saldo: ${saldoAwal} → ${afterDeposit?.balance}`);

  // ---- 2. Penarikan ----
  const w = await requestWithdrawal({ nasabahUserId: budi.id, amount: 5000, method: "CASH", note: "Tes smoke" });
  await setWithdrawalStatus({ id: w.id, status: "DIPROSES", adminId: admin?.id });
  await setWithdrawalStatus({ id: w.id, status: "SELESAI", adminId: admin?.id });
  const afterWithdraw = await db.orm.public.NasabahProfile.where({ userId: budi.id }).first();
  console.log(`2) Penarikan ${w.trxNo}: ${w.status} — saldo → ${afterWithdraw?.balance}`);

  // ---- 3. Koreksi (reversal) ----
  const corrected = await reverseDeposit({
    transactionId: dep.id,
    adminId: admin?.id,
    reason: "Tes smoke: koreksi berat 4,5 → 4,0 kg",
    items: [
      { categoryId: cats[0].id, weightKg: 4.0 },
      { categoryId: cats[1].id, weightKg: 2, discountPct: 10 },
    ],
  });
  console.log(`3) Koreksi ${corrected.trxNo}: total ${corrected.totalAmount} (reversalOf asli: ${corrected.reversedOfId === dep.id})`);

  // ---- 4. Konsistensi ledger vs saldo ----
  const finalProfile = await db.orm.public.NasabahProfile.where({ userId: budi.id }).first();
  const ledgers = await db.orm.public.WalletLedger
    .where({ nasabahId: budi.id })
    .orderBy((l) => l.createdAt.asc())
    .all();
  let running = 0;
  for (const l of ledgers) {
    const amt = Number(l.amount);
    running += l.type === "CREDIT" ? amt : -amt; // DEBIT & REVERSAL mengurangi
  }
  const cocok = Math.abs(running - Number(finalProfile?.balance ?? 0)) < 0.005;
  console.log(`4) Ledger entries: ${ledgers.length} | saldo dari ledger: ${running.toFixed(2)} | saldo profil: ${finalProfile?.balance} | KONSISTEN: ${cocok}`);

  // ---- 5. Audit & notifikasi ----
  const audit = await db.orm.public.AuditLog.aggregate((a) => ({ n: a.count() }));
  const notif = await db.orm.public.Notification.aggregate((a) => ({ n: a.count() }));
  const seq = await db.orm.public.TrxSequence.aggregate((a) => ({ n: a.count() }));
  console.log(`5) AuditLog: ${audit.n} | Notification: ${notif.n} | TrxSequence: ${seq.n}`);

  if (!cocok) throw new Error("LEDGER TIDAK KONSISTEN DENGAN SALDO!");
  console.log("\nSMOKE FASE 1 LULUS ✔");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.close();
  });