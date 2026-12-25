"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { recordAudit } from "@/lib/audit";

export type FormState = { message?: string } | undefined;

const MachineSchema = z.object({
  id: z.string().optional(),
  modelName: z.string().min(2, "Nama/tipe mesin wajib diisi"),
  serialNo: z.string().optional(),
  capacityMinKg: z.coerce.number().min(0),
  capacityMaxKg: z.coerce.number().min(0),
  powerType: z.string().optional(),
  purchaseValue: z.coerce.number().min(0).optional(),
  dpAmount: z.coerce.number().min(0).optional(),
  purchaseDate: z.string().optional(),
  warrantyStatus: z.string().optional(),
  warrantyUntil: z.string().optional(),
  notes: z.string().optional(),
});

/** Registrasi/perbarui aset mesin (FR-G1). */
export async function saveMachineAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = MachineSchema.safeParse({
    id: formData.get("id") || undefined,
    modelName: formData.get("modelName"),
    serialNo: formData.get("serialNo"),
    capacityMinKg: formData.get("capacityMinKg") || 0,
    capacityMaxKg: formData.get("capacityMaxKg") || 0,
    powerType: formData.get("powerType"),
    purchaseValue: formData.get("purchaseValue") || undefined,
    dpAmount: formData.get("dpAmount") || undefined,
    purchaseDate: formData.get("purchaseDate") || undefined,
    warrantyStatus: formData.get("warrantyStatus"),
    warrantyUntil: formData.get("warrantyUntil") || undefined,
    notes: formData.get("notes"),
  });
  if (!parsed.success) {
    return { message: parsed.error.issues[0]?.message ?? "Data mesin tidak valid." };
  }
  const d = parsed.data;
  if (d.capacityMaxKg < d.capacityMinKg) {
    return { message: "Kapasitas maksimum harus ≥ minimum." };
  }

  const data = {
    modelName: d.modelName.trim(),
    serialNo: d.serialNo?.trim() || null,
    capacityMinKg: d.capacityMinKg.toFixed(2),
    capacityMaxKg: d.capacityMaxKg.toFixed(2),
    powerType: d.powerType?.trim() || null,
    purchaseValue: d.purchaseValue !== undefined ? d.purchaseValue.toFixed(2) : null,
    dpAmount: d.dpAmount !== undefined ? d.dpAmount.toFixed(2) : null,
    purchaseDate: d.purchaseDate ? new Date(d.purchaseDate) : null,
    warrantyStatus: d.warrantyStatus?.trim() || null,
    warrantyUntil: d.warrantyUntil ? new Date(d.warrantyUntil) : null,
    notes: d.notes?.trim() || null,
  };

  if (d.id) {
    await db.orm.public.Machine.where({ id: d.id }).updateFirst(data);
    await recordAudit({ userId: admin.id, action: "UPDATE", tableName: "Machine", recordId: d.id, newValue: { modelName: data.modelName } });
  } else {
    const created = await db.orm.public.Machine.create(data);
    await recordAudit({ userId: admin.id, action: "CREATE", tableName: "Machine", recordId: created.id, newValue: { modelName: data.modelName } });
  }
  redirect("/admin/mesin");
}

/** Nonaktifkan mesin (soft delete). */
export async function deactivateMachineAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  try {
    await db.orm.public.Machine.where({ id }).updateFirst({ deletedAt: new Date() });
    await recordAudit({ userId: admin.id, action: "DELETE", tableName: "Machine", recordId: id });
  } catch {
    // best-effort
  }
  redirect("/admin/mesin");
}

const MaintenanceSchema = z.object({
  machineId: z.string().min(1),
  logDate: z.string().optional(),
  type: z.enum(["PREVENTIVE", "REPAIR", "SHARPENING", "SPAREPART"]),
  description: z.string().min(2, "Deskripsi wajib diisi"),
  cost: z.coerce.number().min(0).optional(),
  sparepartUsed: z.string().optional(),
  vendorTicket: z.string().optional(),
});

/** Log perawatan/servis/garansi (FR-G3). */
export async function addMaintenanceLogAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = MaintenanceSchema.safeParse({
    machineId: formData.get("machineId"),
    logDate: formData.get("logDate") || undefined,
    type: formData.get("type"),
    description: formData.get("description"),
    cost: formData.get("cost") || undefined,
    sparepartUsed: formData.get("sparepartUsed"),
    vendorTicket: formData.get("vendorTicket"),
  });
  if (!parsed.success) {
    return { message: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  }
  const d = parsed.data;
  const log = await db.orm.public.MaintenanceLog.create({
    machineId: d.machineId,
    logDate: d.logDate ? new Date(d.logDate) : new Date(),
    type: d.type,
    description: d.description.trim(),
    cost: d.cost !== undefined ? d.cost.toFixed(2) : null,
    sparepartUsed: d.sparepartUsed?.trim() || null,
    vendorTicket: d.vendorTicket?.trim() || null,
  });
  if (d.cost && d.cost > 0) {
    await db.orm.public.CashExpense.create({
      date: d.logDate ? new Date(d.logDate) : new Date(),
      expenseType: d.type === "SPAREPART" ? "SPAREPART" : "OTHER",
      amount: d.cost.toFixed(2),
      refBatchId: null,
      notes: `Perawatan: ${d.description.trim()}`,
      createdById: admin.id,
    });
  }
  await recordAudit({ userId: admin.id, action: "CREATE", tableName: "MaintenanceLog", recordId: log.id });
  redirect("/admin/mesin");
}

/** Checklist onboarding 60 hari (FR-G2): due date, selesai, catatan. */
export async function saveChecklistItemAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const dueDate = String(formData.get("dueDate") ?? "");
  const isDone = formData.get("isDone") === "on";
  const notes = String(formData.get("notes") ?? "");

  try {
    await db.orm.public.OnboardingChecklistItem
      .where({ id })
      .updateFirst({
        dueDate: dueDate ? new Date(dueDate) : null,
        isDone,
        notes: notes.trim() || null,
      });
    await recordAudit({
      userId: admin.id,
      action: "UPDATE",
      tableName: "OnboardingChecklistItem",
      recordId: id,
      newValue: { dueDate: dueDate || null, isDone },
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal menyimpan checklist." };
  }
  redirect("/admin/mesin");
}