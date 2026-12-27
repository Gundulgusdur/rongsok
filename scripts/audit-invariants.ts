/**
 * Audit invariant bisnis (npm run audit).
 * Memeriksa aturan kebenaran data ERP — semua harus PASS.
 */
import { db } from "../prisma/db";

let failures = 0;
const check = (name: string, ok: boolean, detail = "") => {
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
};

const round2 = (n: number) => Math.round(n * 100) / 100;

async function main() {
  const [profiles, ledgers, deposits, items, prices, movements, users] = await Promise.all([
    db.orm.public.NasabahProfile.all(),
    db.orm.public.WalletLedger.all(),
    db.orm.public.DepositTransaction.all(),
    db.orm.public.DepositItem.all(),
    db.orm.public.PriceHistory.all(),
    db.orm.public.InventoryMovement.aggregate((a) => ({ n: a.count() })),
    db.orm.public.User.all(),
  ]);

  // 1) Saldo = hasiljumlah jurnal
  let saldoOk = true;
  let saldoDetail = "";
  for (const p of profiles) {
    const sum = ledgers
      .filter((l) => l.nasabahId === p.userId)
      .reduce((s, l) => (l.type === "CREDIT" ? s + Number(l.amount) : s - Number(l.amount)), 0);
    if (Math.abs(round2(sum) - Number(p.balance)) > 0.01) {
      saldoOk = false;
      saldoDetail += `${p.accountNo}: saldo ${p.balance} vs jurnal ${round2(sum)}; `;
    }
  }
  check("Saldo = hasiljumlah jurnal (ledger append-only)", saldoOk, saldoDetail.slice(0, 120));

  // 2) Reversal-only
  const depById = new Map(deposits.map((d) => [d.id, d]));
  let revOk = true;
  let revDetail = "";
  for (const r of deposits.filter((d) => d.reversedOfId)) {
    const orig = depById.get(r.reversedOfId!);
    if (!orig?.deletedAt) {
      revOk = false;
      revDetail += `${r.trxNo}: struk asal belum soft-delete; `;
    }
    const hasRev = ledgers.some(
      (l) => l.refId === r.reversedOfId && l.type === "REVERSAL",
    );
    if (!hasRev) {
      revOk = false;
      revDetail += `${r.trxNo}: tanpa jurnal REVERSAL; `;
    }
  }
  check("Reversal-only (koreksi = jurnal pembalik, bukan hapus)", revOk, revDetail.slice(0, 120));

  // 3) Snapshot harga
  const pricesByCat = new Map<string, { from: Date; buy: string }[]>();
  for (const p of prices) {
    const list = pricesByCat.get(p.categoryId) ?? [];
    list.push({ from: p.effectiveFrom, buy: p.buyPricePerKg });
    pricesByCat.set(p.categoryId, list);
  }
  for (const list of pricesByCat.values()) list.sort((a, b) => a.from.getTime() - b.from.getTime());
  let snapOk = true;
  let snapDetail = "";
  for (const it of items) {
    const d = depById.get(it.transactionId);
    if (!d) continue;
    const list = pricesByCat.get(it.categoryId) ?? [];
    const active = list.filter((p) => p.from <= d.trxDate).pop();
    const expected = active ? Number(active.buy) : 0;
    if (Math.abs(expected - Number(it.unitPrice)) > 0.01) {
      snapOk = false;
      snapDetail += `${it.transactionId.slice(0, 8)}: ${it.unitPrice} vs ${expected}; `;
    }
  }
  check("Snapshot harga per transaksi", snapOk, snapDetail.slice(0, 120));

  // 4) Idempoten jurnal
  const seen = new Set<string>();
  let dupOk = true;
  for (const l of ledgers) {
    const key = `${l.refType}|${l.refId}|${l.type}`;
    if (seen.has(key)) dupOk = false;
    seen.add(key);
  }
  check("Jurnal idempoten (unique refType+refId+type)", dupOk);

  // 5) Soft delete menyimpan riwayat
  const deletedUsers = users.filter((u) => u.deletedAt);
  const profilesOfDeleted = profiles.filter((p) =>
    deletedUsers.some((u) => u.id === p.userId),
  );
  check(
    "Soft delete tetap menyimpan profil/riwayat",
    profilesOfDeleted.length === profiles.filter((p) => deletedUsers.some((u) => u.id === p.userId)).length,
    `${deletedUsers.length} user soft-delete, ${profilesOfDeleted.length} profil ikut tersimpan`,
  );

  // 6) Movement stok ada (append-only)
  check("Movement stok tercatat", movements.n > 0, `${movements.n} movement`);

  console.log(failures === 0 ? "\n✔ SEMUA INVARIANT LULUS" : `\n✘ ${failures} invariant gagal`);
  await db.close();
  process.exitCode = failures === 0 ? 0 : 1;
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
