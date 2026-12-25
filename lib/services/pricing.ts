import "server-only";
import { db } from "@/prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { recordAudit } from "@/lib/audit";
import { formatIDR } from "@/lib/format";
import { createAndSend } from "./notify";

/** Harga aktif = PriceHistory terbaru dengan effectiveFrom <= sekarang (FR-B2). */
export async function getActivePrice(categoryId: string) {
  return db.orm.public.PriceHistory
    .where((p) => and(p.categoryId.eq(categoryId), p.effectiveFrom.lte(new Date())))
    .orderBy((p) => p.effectiveFrom.desc())
    .first();
}

export type CatalogItem = {
  id: string;
  name: string;
  polymerCode: string;
  color: string | null;
  stage: string;
  isActive: boolean;
  sortOrder: number;
  buyPricePerKg: string | null;
  sellPricePerKg: string | null;
};

/**
 * Katalog kategori + harga aktifnya (untuk form setoran & halaman harga portal).
 * Harga diambil dari PriceHistory terbaru per kategori yang effectiveFrom-nya <= sekarang.
 */
export async function listCatalog(params?: {
  stage?: "RAW" | "SORTED" | "FLAKES";
  onlyActive?: boolean;
}): Promise<CatalogItem[]> {
  const categories = await db.orm.public.PlasticCategory
    .where((c) =>
      and(
        ...(params?.stage ? [c.stage.eq(params.stage)] : []),
        ...(params?.onlyActive ? [c.isActive.eq(true)] : []),
      ),
    )
    .orderBy((c) => c.sortOrder.asc())
    .all();

  const ids = categories.map((c) => c.id);
  const priceMap = new Map<string, { buy: string; sell: string }>();
  if (ids.length > 0) {
    const prices = await db.orm.public.PriceHistory
      .where((p) => p.categoryId.in(ids))
      .orderBy((p) => p.effectiveFrom.desc())
      .all();
    for (const p of prices) {
      if (p.effectiveFrom <= new Date() && !priceMap.has(p.categoryId)) {
        priceMap.set(p.categoryId, { buy: p.buyPricePerKg, sell: p.sellPricePerKg });
      }
    }
  }

  return categories.map((c) => ({
    id: c.id,
    name: c.name,
    polymerCode: c.polymerCode,
    color: c.color,
    stage: c.stage,
    isActive: c.isActive,
    sortOrder: c.sortOrder,
    buyPricePerKg: priceMap.get(c.id)?.buy ?? null,
    sellPricePerKg: priceMap.get(c.id)?.sell ?? null,
  }));
}

/** Harga terkini satu kategori (untuk halaman master-data). */
export async function getLatestPrice(categoryId: string) {
  const prices = await db.orm.public.PriceHistory
    .where({ categoryId })
    .orderBy((p) => p.effectiveFrom.desc())
    .all();
  return prices[0] ?? null;
}

/** Harga historis satu kategori (terbaru dulu). */
export async function listPriceHistory(categoryId: string) {
  return db.orm.public.PriceHistory
    .where({ categoryId })
    .orderBy((p) => p.effectiveFrom.desc())
    .all();
}

/** Tambah harga baru (tidak mutate yang lama — FR-B2). */
export async function setPrice(params: {
  categoryId: string;
  buyPricePerKg: string;
  sellPricePerKg: string;
  effectiveFrom?: Date;
  note?: string;
  userId?: string;
}) {
  const before = await getLatestPrice(params.categoryId);
  const price = await db.orm.public.PriceHistory.create({
    categoryId: params.categoryId,
    buyPricePerKg: params.buyPricePerKg,
    sellPricePerKg: params.sellPricePerKg,
    effectiveFrom: params.effectiveFrom ?? new Date(),
    note: params.note ?? null,
    createdById: params.userId ?? null,
  });
  await recordAudit({
    userId: params.userId ?? null,
    action: "PRICE_CHANGE",
    tableName: "PriceHistory",
    recordId: price.id,
    oldValue: before ? { buy: before.buyPricePerKg, sell: before.sellPricePerKg } : null,
    newValue: { buy: params.buyPricePerKg, sell: params.sellPricePerKg },
  });

  // Notifikasi broadcast: harga beli/jual berubah (FR-A3)
  const category = await db.orm.public.PlasticCategory.where({ id: params.categoryId }).first();
  await createAndSend(db, {
    userId: null,
    type: "PRICE_CHANGED",
    title: "Harga plastik diperbarui",
    body: `${category?.name ?? "Kategori"} — beli ${formatIDR(Number(params.buyPricePerKg))}/kg, jual ${formatIDR(Number(params.sellPricePerKg))}/kg.`,
    refType: "PRICE",
    refId: price.id,
  });

  return price;
}