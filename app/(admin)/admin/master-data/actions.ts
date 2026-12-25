"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/prisma/db";
import { recordAudit } from "@/lib/audit";
import { requireAdmin } from "@/lib/dal";
import { setPrice } from "@/lib/services/pricing";

export type FormState = { message?: string } | undefined;

const POLYMERS = ["PET", "PP", "LD", "HDPE", "RESIDU"] as const;
const STAGES = ["RAW", "SORTED", "FLAKES"] as const;

const CategorySchema = z.object({
  id: z.string().optional(),
  name: z.string().min(2, "Nama kategori minimal 2 karakter"),
  polymerCode: z.enum(POLYMERS),
  color: z.string().optional(),
  stage: z.enum(STAGES),
  description: z.string().optional(),
  sortOrder: z.coerce.number().int().min(0),
});

/** Buat / ubah kategori plastik (FR-B1). */
export async function saveCategory(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const isActive = formData.get("isActive") === "on";

  const parsed = CategorySchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    polymerCode: formData.get("polymerCode"),
    color: formData.get("color"),
    stage: formData.get("stage"),
    description: formData.get("description"),
    sortOrder: formData.get("sortOrder") || 0,
  });
  if (!parsed.success) {
    return { message: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  }
  const d = parsed.data;

  try {
    const nameExists = await db.orm.public.PlasticCategory
      .where({ name: d.name.trim() })
      .first();
    if (nameExists && nameExists.id !== d.id) {
      return { message: "Nama kategori sudah dipakai." };
    }

    if (d.id) {
      const before = await db.orm.public.PlasticCategory.where({ id: d.id }).first();
      await db.orm.public.PlasticCategory
        .where({ id: d.id })
        .updateFirst({
          name: d.name.trim(),
          polymerCode: d.polymerCode,
          color: d.color?.trim() || null,
          stage: d.stage,
          description: d.description?.trim() || null,
          isActive,
          sortOrder: d.sortOrder,
        });
      await recordAudit({
        userId: user.id,
        action: "UPDATE",
        tableName: "PlasticCategory",
        recordId: d.id,
        oldValue: before
          ? { name: before.name, polymerCode: before.polymerCode, color: before.color, stage: before.stage, isActive: before.isActive, sortOrder: before.sortOrder }
          : null,
        newValue: { name: d.name.trim(), polymerCode: d.polymerCode, color: d.color?.trim() || null, stage: d.stage, isActive, sortOrder: d.sortOrder },
      });
    } else {
      const created = await db.orm.public.PlasticCategory.create({
        name: d.name.trim(),
        polymerCode: d.polymerCode,
        color: d.color?.trim() || null,
        stage: d.stage,
        description: d.description?.trim() || null,
        isActive,
        sortOrder: d.sortOrder,
      });
      await recordAudit({
        userId: user.id,
        action: "CREATE",
        tableName: "PlasticCategory",
        recordId: created.id,
        newValue: { name: d.name.trim(), polymerCode: d.polymerCode, color: d.color?.trim() || null, stage: d.stage },
      });
    }
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal menyimpan kategori." };
  }

  redirect("/admin/master-data");
}

/** Tambah harga baru per varian (FR-B2 — histori, bukan mutate). */
export async function savePrice(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireAdmin();
  const categoryId = String(formData.get("categoryId") ?? "");
  const buyRaw = String(formData.get("buyPricePerKg") ?? "");
  const sellRaw = String(formData.get("sellPricePerKg") ?? "");
  const effectiveFromRaw = String(formData.get("effectiveFrom") ?? "");
  const note = String(formData.get("note") ?? "");

  const buy = Number(buyRaw);
  const sell = Number(sellRaw);
  if (!categoryId) return { message: "Kategori wajib dipilih." };
  if (!Number.isFinite(buy) || buy < 0) return { message: "Harga beli tidak valid (≥ 0)." };
  if (!Number.isFinite(sell) || sell < 0) return { message: "Harga jual tidak valid (≥ 0)." };

  try {
    await setPrice({
      categoryId,
      buyPricePerKg: buy.toFixed(2),
      sellPricePerKg: sell.toFixed(2),
      effectiveFrom: effectiveFromRaw ? new Date(effectiveFromRaw) : new Date(),
      note: note.trim() || undefined,
      userId: user.id,
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal menyimpan harga." };
  }

  redirect(`/admin/master-data/${categoryId}`);
}