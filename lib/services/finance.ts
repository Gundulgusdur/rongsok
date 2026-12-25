import "server-only";
import { db } from "@/prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";

/**
 * Posisi kas (FR-H1 / Risiko 1): pisahkan KAS OPERASIONAL USAHA dari
 * DANA TITIPAN NASABAH (liabilitas saldo). Warning bila kas < kewajiban.
 */
export async function getCashPosition() {
  const [payments, expenses, withdrawals, profiles] = await Promise.all([
    db.orm.public.Payment.aggregate((a) => ({ total: a.sum("amount") })),
    db.orm.public.CashExpense.aggregate((a) => ({ total: a.sum("amount") })),
    db.orm.public.WithdrawalRequest
      .where((w) => w.status.eq("SELESAI"))
      .aggregate((a) => ({ total: a.sum("amount") })),
    db.orm.public.NasabahProfile.all(),
  ]);

  const inflow = Number(payments.total ?? 0);
  const expenseOut = Number(expenses.total ?? 0);
  const withdrawOut = Number(withdrawals.total ?? 0);
  const liabilities = profiles.reduce((s, p) => s + Number(p.balance), 0);
  const cash = inflow - expenseOut - withdrawOut;

  return {
    inflow,
    expenseOut,
    withdrawOut,
    cash,
    liabilities,
    ratio: liabilities > 0 ? cash / liabilities : null,
    warning: cash < liabilities,
  };
}

export type CategoryBreakdown = {
  categoryId: string;
  name: string;
  revenue: number;
  revenueKg: number;
  rawCost: number;
  rawCostKg: number;
  margin: number;
  marginPerKg: number | null;
};

export type PnlResult = {
  from: Date;
  to: Date;
  revenue: number;
  rawCost: number;
  expenses: { consumable: number; energy: number; labor: number; freight: number; sparepart: number; other: number };
  totalExpenses: number;
  margin: number;
  sentWeightKg: number;
  marginPerKg: number | null;
  collectedWeightKg: number;
  depositCount: number;
  production: { batchCount: number; outputKg: number; avgYieldPct: number | null };
  breakdown: CategoryBreakdown[];
};

/**
 * Laba/Rugi periode (FR-H2): Pendapatan − (Bahan Baku + Consumables & Energi +
 * Tenaga Kerja + Ekspedisi). Breakdown per jenis & warna dari data setoran
 * (bahan baku) dan pengiriman (pendapatan).
 */
export async function getPnl(params: { from: Date; to: Date }): Promise<PnlResult> {
  const { from, to } = params;

  const [shipments, deposits, expenses, batches] = await Promise.all([
    db.orm.public.OfftakerShipment
      .where((s) => and(s.sentDate.gte(from), s.sentDate.lte(to)))
      .all(),
    db.orm.public.DepositTransaction
      .where((t) => and(t.trxDate.gte(from), t.trxDate.lte(to), t.deletedAt.isNull()))
      .all(),
    db.orm.public.CashExpense
      .where((e) => and(e.date.gte(from), e.date.lte(to)))
      .all(),
    db.orm.public.ProductionBatch
      .where((b) => and(b.endedAt.isNotNull(), b.startedAt.gte(from), b.startedAt.lte(to)))
      .all(),
  ]);

  // Item pengiriman & setoran
  const shipmentIds = shipments.map((s) => s.id);
  const depositIds = deposits.map((d) => d.id);
  const [shipItems, depItems] = await Promise.all([
    shipmentIds.length
      ? db.orm.public.ShipmentItem.where((i) => i.shipmentId.in(shipmentIds)).all()
      : Promise.resolve([]),
    depositIds.length
      ? db.orm.public.DepositItem.where((i) => i.transactionId.in(depositIds)).all()
      : Promise.resolve([]),
  ]);

  // Nama kategori (union dua sisi)
  const catIds = [
    ...new Set([...shipItems.map((i) => i.categoryId), ...depItems.map((i) => i.categoryId)]),
  ];
  const cats = catIds.length
    ? await db.orm.public.PlasticCategory.where((c) => c.id.in(catIds)).all()
    : [];
  const catName = new Map(cats.map((c) => [c.id, c.name]));

  const round2 = (n: number) => Math.round(n * 100) / 100;

  // Breakdown per kategori
  const bd = new Map<string, CategoryBreakdown>();
  const ensure = (categoryId: string): CategoryBreakdown => {
    let row = bd.get(categoryId);
    if (!row) {
      row = {
        categoryId,
        name: catName.get(categoryId) ?? categoryId,
        revenue: 0,
        revenueKg: 0,
        rawCost: 0,
        rawCostKg: 0,
        margin: 0,
        marginPerKg: null,
      };
      bd.set(categoryId, row);
    }
    return row;
  };

  for (const i of shipItems) {
    const row = ensure(i.categoryId);
    row.revenue += Number(i.subtotal ?? 0);
    row.revenueKg += Number(i.netWeightKg);
  }
  for (const i of depItems) {
    const row = ensure(i.categoryId);
    row.rawCost += Number(i.subtotal);
    row.rawCostKg += Number(i.weightKg);
  }
  const breakdown = [...bd.values()].map((row) => {
    row.revenue = round2(row.revenue);
    row.rawCost = round2(row.rawCost);
    row.revenueKg = round2(row.revenueKg);
    row.rawCostKg = round2(row.rawCostKg);
    row.margin = round2(row.revenue - row.rawCost);
    row.marginPerKg = row.revenueKg > 0 ? round2(row.margin / row.revenueKg) : null;
    return row;
  });

  // Ekspensi per tipe
  const expensesByType = { consumable: 0, energy: 0, labor: 0, freight: 0, sparepart: 0, other: 0 };
  for (const e of expenses) {
    const amt = Number(e.amount);
    switch (e.expenseType) {
      case "CONSUMABLE": expensesByType.consumable += amt; break;
      case "ENERGY": expensesByType.energy += amt; break;
      case "LABOR": expensesByType.labor += amt; break;
      case "FREIGHT": expensesByType.freight += amt; break;
      case "SPAREPART": expensesByType.sparepart += amt; break;
      default: expensesByType.other += amt;
    }
  }

  const revenue = round2(shipItems.reduce((s, i) => s + Number(i.subtotal ?? 0), 0));
  const rawCost = round2(depItems.reduce((s, i) => s + Number(i.subtotal), 0));
  const totalExpenses = round2(
    expensesByType.consumable + expensesByType.energy + expensesByType.labor +
    expensesByType.freight + expensesByType.sparepart + expensesByType.other,
  );
  const margin = round2(revenue - rawCost - totalExpenses);
  const sentWeightKg = round2(shipments.reduce((s, sh) => s + Number(sh.sentWeightKg), 0));

  const completedBatches = batches.filter((b) => b.endedAt !== null);
  const outputKg = round2(completedBatches.reduce((s, b) => s + Number(b.outputWeightKg), 0));
  const avgYieldPct =
    completedBatches.length > 0
      ? round2(completedBatches.reduce((s, b) => s + Number(b.yieldPct), 0) / completedBatches.length)
      : null;

  return {
    from,
    to,
    revenue,
    rawCost,
    expenses: {
      consumable: round2(expensesByType.consumable),
      energy: round2(expensesByType.energy),
      labor: round2(expensesByType.labor),
      freight: round2(expensesByType.freight),
      sparepart: round2(expensesByType.sparepart),
      other: round2(expensesByType.other),
    },
    totalExpenses,
    margin,
    sentWeightKg,
    marginPerKg: sentWeightKg > 0 ? round2(margin / sentWeightKg) : null,
    collectedWeightKg: round2(deposits.reduce((s, d) => s + Number(d.totalWeightKg), 0)),
    depositCount: deposits.length,
    production: {
      batchCount: completedBatches.length,
      outputKg,
      avgYieldPct,
    },
    breakdown,
  };
}

/** Berat setoran harian per kategori untuk chart & top jenis (dashboard). */
export async function getCollectionSeries(from: Date, to: Date) {
  const deposits = await db.orm.public.DepositTransaction
    .where((t) => and(t.trxDate.gte(from), t.trxDate.lte(to), t.deletedAt.isNull()))
    .all();
  const ids = deposits.map((d) => d.id);
  const items = ids.length
    ? await db.orm.public.DepositItem.where((i) => i.transactionId.in(ids)).all()
    : [];
  const catIds = [...new Set(items.map((i) => i.categoryId))];
  const cats = catIds.length
    ? await db.orm.public.PlasticCategory.where((c) => c.id.in(catIds)).all()
    : [];
  const catName = new Map(cats.map((c) => [c.id, c.name]));

  // Bucket harian (WIB)
  const dayMap = new Map<string, number>();
  const trxDay = new Map(deposits.map((d) => [d.id, d.trxDate]));
  for (const i of items) {
    const d = trxDay.get(i.transactionId);
    if (!d) continue;
    const key = new Intl.DateTimeFormat("en-CA", {
      year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Asia/Jakarta",
    }).format(d);
    dayMap.set(key, (dayMap.get(key) ?? 0) + Number(i.weightKg));
  }

  // Top kategori
  const perCat = new Map<string, { kg: number; value: number }>();
  for (const i of items) {
    const row = perCat.get(i.categoryId) ?? { kg: 0, value: 0 };
    row.kg += Number(i.weightKg);
    row.value += Number(i.subtotal);
    perCat.set(i.categoryId, row);
  }
  const topCategories = [...perCat.entries()]
    .map(([categoryId, v]) => ({ categoryId, name: catName.get(categoryId) ?? categoryId, kg: v.kg, value: v.value }))
    .sort((a, b) => b.kg - a.kg)
    .slice(0, 5);

  return { dayMap: [...dayMap.entries()].map(([day, kg]) => ({ day, kg })), topCategories };
}