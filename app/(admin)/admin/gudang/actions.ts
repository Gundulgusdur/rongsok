"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/dal";
import {
  intakeRawStock,
  intakeSupplies,
  sortStock,
  runStockOpname,
  bagFlakes,
} from "@/lib/services/inventory";

export type FormState = { message?: string } | undefined;

/** Pemasukan bahan ke WH-RAW. */
export async function intakeRawAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  try {
    await intakeRawStock({
      categoryId: String(formData.get("categoryId") ?? ""),
      weightKg: String(formData.get("weightKg") ?? ""),
      note: String(formData.get("note") ?? ""),
      userId: admin.id,
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal mencatat pemasukan." };
  }
  redirect("/admin/gudang");
}

/** Pemasukan bahan habis pakai / suku cadang ke WH-SUP. */
export async function intakeSuppliesAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  try {
    await intakeSupplies({
      consumableId: String(formData.get("consumableId") ?? ""),
      quantity: String(formData.get("quantity") ?? ""),
      unitCost: String(formData.get("unitCost") ?? "0"),
      note: String(formData.get("note") ?? ""),
      userId: admin.id,
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal mencatat pemasukan." };
  }
  redirect("/admin/gudang");
}

/** Sortasi WH-RAW → WH-SORT (+ residu). */
export async function sortAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  try {
    await sortStock({
      rawItemId: String(formData.get("rawItemId") ?? ""),
      sortedWeightKg: String(formData.get("sortedWeightKg") ?? ""),
      residueWeightKg: String(formData.get("residueWeightKg") ?? "0"),
      note: String(formData.get("note") ?? ""),
      userId: admin.id,
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal mencatat sortasi." };
  }
  redirect("/admin/gudang/sortasi");
}

const RowsSchema = z.array(
  z.object({
    itemId: z.string().min(1),
    physicalQty: z.union([z.string(), z.number()]),
  }),
);

/** Stock opname + penyesuaian selisih (FR-E2). */
export async function opnameAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  let rows: z.infer<typeof RowsSchema>;
  try {
    const parsed = RowsSchema.safeParse(JSON.parse(String(formData.get("rows") ?? "[]")));
    if (!parsed.success) return { message: "Baris opname tidak valid." };
    rows = parsed.data;
  } catch {
    return { message: "Baris opname tidak terbaca." };
  }
  if (rows.length === 0) return { message: "Tidak ada item untuk diopname." };

  let opnameUrl: string;
  try {
    const opname = await runStockOpname({
      warehouseCode: String(formData.get("warehouseCode") ?? ""),
      rows: rows.map((r) => ({ itemId: r.itemId, physicalQty: r.physicalQty })),
      notes: String(formData.get("notes") ?? ""),
      userId: admin.id,
    });
    opnameUrl = `/admin/gudang?opname=${opname.opnameNo}`;
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal menjalankan opname." };
  }
  redirect(opnameUrl);
}

/** Pengemasan curahan WH-FG → karung per lot. */
export async function baggingAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  try {
    await bagFlakes({
      bulkItemId: String(formData.get("bulkItemId") ?? ""),
      lotNo: String(formData.get("lotNo") ?? ""),
      quantity: String(formData.get("quantity") ?? ""),
      note: String(formData.get("note") ?? ""),
      userId: admin.id,
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal mengemas lot." };
  }
  redirect("/admin/gudang/kemasan");
}