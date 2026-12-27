import "server-only";
import { db } from "@/prisma/db";
import { nextTrxNoInTx } from "@/lib/trx-no";
import { recordAudit } from "@/lib/audit";
import { formatIDR } from "@/lib/format";
import { ensureInventoryItem, addMovement, WAREHOUSES } from "./inventory";
import { createAndSend } from "./notify";

export type DepositItemInput = {
  categoryId: string;
  weightKg: number | string;
  discountPct?: number | string;
  conditionNote?: string;
};

export type ComputedDepositItem = {
  categoryId: string;
  categoryName: string;
  weightKg: string;
  unitPrice: string;
  discountPct: string;
  conditionNote: string | null;
  subtotal: string;
};

const round2 = (n: number) => Math.round(n * 100) / 100;
export const fmt2 = (n: number) => round2(n).toFixed(2);

/** Validasi + kalkulasi item (snapshot harga aktif saat transaksi — FR-B2/C1). */
export async function computeDepositItems(items: DepositItemInput[]): Promise<ComputedDepositItem[]> {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Minimal satu item setoran.");
  }

  const ids = [...new Set(items.map((i) => i.categoryId).filter(Boolean))];
  const [cats, prices] = await Promise.all([
    db.orm.public.PlasticCategory.where((c) => c.id.in(ids)).all(),
    db.orm.public.PriceHistory
      .where((p) => p.categoryId.in(ids))
      .orderBy((p) => p.effectiveFrom.desc())
      .all(),
  ]);

  const catMap = new Map(cats.map((c) => [c.id, c]));
  const priceMap = new Map<string, { buy: string }>();
  for (const p of prices) {
    if (p.effectiveFrom <= new Date() && !priceMap.has(p.categoryId)) {
      priceMap.set(p.categoryId, { buy: p.buyPricePerKg });
    }
  }

  const computed: ComputedDepositItem[] = [];
  for (const it of items) {
    const category = catMap.get(it.categoryId);
    if (!category) throw new Error("Ada kategori yang tidak ditemukan.");

    const weight = round2(Number(it.weightKg));
    if (!Number.isFinite(weight) || weight <= 0) {
      throw new Error(`Berat tidak valid untuk ${category.name}.`);
    }
    const discount = Number(it.discountPct ?? 0);
    if (!Number.isFinite(discount) || discount < 0 || discount > 100) {
      throw new Error(`Potongan harus 0–100 untuk ${category.name}.`);
    }

    const unitPrice = Number(priceMap.get(it.categoryId)?.buy ?? "0");
    const subtotal = round2(weight * unitPrice * (1 - discount / 100));
    computed.push({
      categoryId: it.categoryId,
      categoryName: category.name,
      weightKg: fmt2(weight),
      unitPrice: fmt2(unitPrice),
      discountPct: fmt2(discount),
      conditionNote: it.conditionNote?.trim() ? it.conditionNote.trim() : null,
      subtotal: fmt2(subtotal),
    });
  }
  return computed;
}

export function sumDeposit(computed: ComputedDepositItem[]) {
  const totalWeightKg = round2(computed.reduce((s, i) => s + Number(i.weightKg), 0));
  const totalAmount = round2(computed.reduce((s, i) => s + Number(i.subtotal), 0));
  return { totalWeightKg, totalAmount };
}

/**
 * Catat setoran multi-item (FR-C1): transaksi + items + jurnal CREDIT ledger
 * + update saldo (immutable ledger, FR-C2) + notifikasi + audit.
 */
export async function createDeposit(params: {
  nasabahUserId: string;
  items: DepositItemInput[];
  adminId?: string;
  note?: string;
  branchId?: string | null;
  /** Channel setoran: antar sendiri (default) atau menjemput. */
  channel?: "DROP_OFF" | "PICKUP";
  /** Permintaan jemput yang ditautkan bila channel PICKUP. */
  pickupRequestId?: string | null;
}) {
  const computed = await computeDepositItems(params.items);
  const { totalWeightKg, totalAmount } = sumDeposit(computed);

  return db.transaction(async (tx) => {
    const profile = await tx.orm.public.NasabahProfile
      .where({ userId: params.nasabahUserId })
      .forUpdate()
      .first();
    if (!profile) throw new Error("Profil nasabah tidak ditemukan.");

    const trxNo = await nextTrxNoInTx(tx, "STN");
    const deposit = await tx.orm.public.DepositTransaction.create({
      trxNo,
      nasabahId: profile.userId,
      trxDate: new Date(),
      totalWeightKg: fmt2(totalWeightKg),
      totalAmount: fmt2(totalAmount),
      note: params.note?.trim() || null,
      branchId: params.branchId ?? null,
      channel: params.channel ?? "DROP_OFF",
      pickupRequestId: params.pickupRequestId ?? null,
      createdById: params.adminId ?? null,
    });

    for (const i of computed) {
      await tx.orm.public.DepositItem.create({
        transactionId: deposit.id,
        categoryId: i.categoryId,
        weightKg: i.weightKg,
        unitPrice: i.unitPrice,
        discountPct: i.discountPct,
        conditionNote: i.conditionNote,
        subtotal: i.subtotal,
      });
      // Mutasi stok: bahan masuk WH-SORT per kategori (FR-E1)
      const stockItem = await ensureInventoryItem(
        { warehouseCode: WAREHOUSES.SORT, categoryId: i.categoryId },
        tx,
      );
      await addMovement(
        { itemId: stockItem.id, refType: "DEPOSIT", refId: deposit.id, quantity: Number(i.weightKg), userId: params.adminId },
        tx,
      );
    }

    const balanceAfter = round2(Number(profile.balance) + totalAmount);
    await tx.orm.public.WalletLedger.create({
      nasabahId: profile.userId,
      type: "CREDIT",
      refType: "DEPOSIT",
      refId: deposit.id,
      amount: fmt2(totalAmount),
      balanceAfter: fmt2(balanceAfter),
      createdById: params.adminId ?? null,
    });
    await tx.orm.public.NasabahProfile
      .where({ id: profile.id })
      .updateFirst({ balance: fmt2(balanceAfter) });

    await createAndSend(tx, {
      userId: profile.userId,
      type: "DEPOSIT_VERIFIED",
      title: "Setoran tercatat",
      body: `${trxNo} — ${fmt2(totalWeightKg)} kg senilai ${formatIDR(totalAmount)}. Saldo diperbarui.`,
      refType: "DEPOSIT",
      refId: deposit.id,
    });

    await recordAudit(
      {
        userId: params.adminId ?? null,
        action: "CREATE",
        tableName: "DepositTransaction",
        recordId: deposit.id,
        newValue: { trxNo, totalWeightKg: fmt2(totalWeightKg), totalAmount: fmt2(totalAmount) },
      },
      tx,
    );

    return deposit;
  });
}

/**
 * Koreksi setoran (FR-C2 reversal-only): jurnal REVERSAL membatalkan transaksi
 * lama (soft-delete + alasan wajib), lalu jurnal CREDIT untuk transaksi koreksi.
 */
export async function reverseDeposit(params: {
  transactionId: string;
  adminId?: string;
  reason: string;
  items: DepositItemInput[];
  note?: string;
}) {
  if (!params.reason?.trim()) throw new Error("Alasan koreksi wajib diisi.");
  const computed = await computeDepositItems(params.items);
  const { totalWeightKg, totalAmount } = sumDeposit(computed);

  return db.transaction(async (tx) => {
    const original = await tx.orm.public.DepositTransaction
      .where({ id: params.transactionId })
      .first();
    if (!original) throw new Error("Transaksi tidak ditemukan.");
    if (original.deletedAt) throw new Error("Transaksi sudah dibatalkan.");
    if (original.reversedOfId) throw new Error("Transaksi koreksi tidak bisa dikoreksi lagi.");

    const profile = await tx.orm.public.NasabahProfile
      .where({ userId: original.nasabahId })
      .forUpdate()
      .first();
    if (!profile) throw new Error("Profil nasabah tidak ditemukan.");

    // 1) Jurnal pembalik untuk transaksi asli
    const origAmount = Number(original.totalAmount);
    const afterReversal = round2(Number(profile.balance) - origAmount);
    await tx.orm.public.WalletLedger.create({
      nasabahId: original.nasabahId,
      type: "REVERSAL",
      refType: "DEPOSIT",
      refId: original.id,
      amount: fmt2(origAmount),
      balanceAfter: fmt2(afterReversal),
      reason: params.reason.trim(),
      createdById: params.adminId ?? null,
    });
    await tx.orm.public.DepositTransaction
      .where({ id: original.id })
      .updateFirst({ deletedAt: new Date() });

    // 2) Transaksi koreksi (pola sama dengan createDeposit)
    const trxNo = await nextTrxNoInTx(tx, "STN");
    const corrected = await tx.orm.public.DepositTransaction.create({
      trxNo,
      nasabahId: original.nasabahId,
      trxDate: new Date(),
      totalWeightKg: fmt2(totalWeightKg),
      totalAmount: fmt2(totalAmount),
      note: params.note?.trim() || null,
      branchId: original.branchId,
      createdById: params.adminId ?? null,
      reversedOfId: original.id,
      reversalReason: params.reason.trim(),
    });
    // Stok item asli dibalik (WH-SORT −)
    const origItems = await tx.orm.public.DepositItem
      .where({ transactionId: original.id })
      .all();
    for (const oi of origItems) {
      const stockItem = await ensureInventoryItem(
        { warehouseCode: WAREHOUSES.SORT, categoryId: oi.categoryId },
        tx,
      );
      await addMovement(
        {
          itemId: stockItem.id,
          refType: "ADJUSTMENT",
          refId: original.id,
          quantity: -Number(oi.weightKg),
          note: `Pembatalan ${original.trxNo}`,
          userId: params.adminId,
        },
        tx,
      );
    }

    // Item transaksi koreksi + stok +
    for (const i of computed) {
      await tx.orm.public.DepositItem.create({
        transactionId: corrected.id,
        categoryId: i.categoryId,
        weightKg: i.weightKg,
        unitPrice: i.unitPrice,
        discountPct: i.discountPct,
        conditionNote: i.conditionNote,
        subtotal: i.subtotal,
      });
      const stockItem = await ensureInventoryItem(
        { warehouseCode: WAREHOUSES.SORT, categoryId: i.categoryId },
        tx,
      );
      await addMovement(
        { itemId: stockItem.id, refType: "DEPOSIT", refId: corrected.id, quantity: Number(i.weightKg), userId: params.adminId },
        tx,
      );
    }

    const balanceAfter = round2(afterReversal + totalAmount);
    await tx.orm.public.WalletLedger.create({
      nasabahId: original.nasabahId,
      type: "CREDIT",
      refType: "DEPOSIT",
      refId: corrected.id,
      amount: fmt2(totalAmount),
      balanceAfter: fmt2(balanceAfter),
      createdById: params.adminId ?? null,
    });
    await tx.orm.public.NasabahProfile
      .where({ id: profile.id })
      .updateFirst({ balance: fmt2(balanceAfter) });

    await recordAudit(
      {
        userId: params.adminId ?? null,
        action: "REVERSAL",
        tableName: "DepositTransaction",
        recordId: corrected.id,
        oldValue: { trxNo: original.trxNo, totalAmount: original.totalAmount },
        newValue: {
          trxNo,
          totalAmount: fmt2(totalAmount),
          reason: params.reason.trim(),
          reversalOf: original.trxNo,
        },
      },
      tx,
    );

    return corrected;
  });
}