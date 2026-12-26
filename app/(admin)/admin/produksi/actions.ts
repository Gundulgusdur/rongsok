"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { createBatch, completeBatch } from "@/lib/services/production";

export type FormState = { message?: string } | undefined;

/** Perintah kerja produksi (FR-D1). */
export async function createBatchAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  let batchUrl: string;
  try {
    const adminRow = await db.orm.public.User.where({ id: admin.id }).first();
    const batch = await createBatch({
      sourceCategoryId: String(formData.get("sourceCategoryId") ?? ""),
      machineId: String(formData.get("machineId") ?? "") || null,
      operatorName: String(formData.get("operatorName") ?? ""),
      shift: String(formData.get("shift") ?? ""),
      startedAt: new Date(String(formData.get("startedAt") ?? "")),
      inputWeightKg: String(formData.get("inputWeightKg") ?? ""),
      notes: String(formData.get("notes") ?? ""),
      adminId: admin.id,
      branchId: adminRow?.branchId ?? null,
    });
    batchUrl = `/admin/produksi/${batch.id}`;
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal membuat batch." };
  }
  // redirect di luar try/catch agar NEXT_REDIRECT tidak tertelan.
  redirect(batchUrl);
}

const ConsumablesSchema = z.array(
  z.object({
    kind: z.enum(["CHEMICAL", "ENERGY", "WATER"]),
    itemId: z.string().optional(),
    label: z.string().optional(),
    quantity: z.union([z.string(), z.number()]),
    unit: z.string().min(1),
    cost: z.union([z.string(), z.number()]).optional(),
  }),
);

/** Selesaikan batch: output, residu, rendemen, consumables (FR-D2/D3). */
export async function completeBatchAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const batchId = String(formData.get("batchId") ?? "");

  let consumables: z.infer<typeof ConsumablesSchema> = [];
  try {
    const parsed = ConsumablesSchema.safeParse(JSON.parse(String(formData.get("consumables") ?? "[]")));
    if (parsed.success) consumables = parsed.data;
  } catch {
    consumables = [];
  }

  try {
    await completeBatch({
      batchId,
      endedAt: new Date(String(formData.get("endedAt") ?? "")),
      outputWeightKg: String(formData.get("outputWeightKg") ?? "0"),
      residueWeightKg: String(formData.get("residueWeightKg") ?? "0"),
      consumables: consumables.map((c) => ({
        kind: c.kind,
        itemId: c.itemId || null,
        label: c.label || null,
        quantity: c.quantity,
        unit: c.unit,
        cost: c.cost,
      })),
      adminId: admin.id,
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal menyelesaikan batch." };
  }
  redirect(`/admin/produksi/${batchId}`);
}