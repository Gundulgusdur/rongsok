"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { recordAudit } from "@/lib/audit";

export type FormState = { message?: string } | undefined;

/** Jadwalkan penjemputan (FR-C4). */
export async function schedulePickupAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const dateRaw = String(formData.get("scheduledDate") ?? "");
  if (!dateRaw) return { message: "Tanggal wajib diisi." };

  try {
    await db.orm.public.PickupRequest
      .where({ id })
      .updateFirst({ scheduledDate: new Date(dateRaw) });
    await recordAudit({
      userId: admin.id,
      action: "UPDATE",
      tableName: "PickupRequest",
      recordId: id,
      newValue: { scheduledDate: dateRaw },
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal menjadwalkan." };
  }
  redirect("/admin/penjemputan");
}

/** Tandai penjemputan selesai. */
export async function completePickupAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  try {
    await db.orm.public.PickupRequest
      .where({ id })
      .updateFirst({ isCompleted: true });
    await recordAudit({
      userId: admin.id,
      action: "UPDATE",
      tableName: "PickupRequest",
      recordId: id,
      newValue: { isCompleted: true },
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal memperbarui." };
  }
  redirect("/admin/penjemputan");
}