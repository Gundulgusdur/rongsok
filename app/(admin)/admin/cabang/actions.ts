"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { recordAudit } from "@/lib/audit";

export type FormState = { message?: string } | undefined;

const BranchSchema = z.object({
  id: z.string().optional(),
  code: z.string().min(1, "Kode cabang wajib diisi"),
  name: z.string().min(2, "Nama cabang wajib diisi"),
  address: z.string().optional(),
});

/** CRUD cabang (persiapan multi-cabang — Fase 3). */
export async function saveBranchAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = BranchSchema.safeParse({
    id: formData.get("id") || undefined,
    code: formData.get("code"),
    name: formData.get("name"),
    address: formData.get("address"),
  });
  if (!parsed.success) {
    return { message: parsed.error.issues[0]?.message ?? "Data cabang tidak valid." };
  }
  const d = parsed.data;

  try {
    const codeExists = await db.orm.public.Branch.where({ code: d.code.trim() }).first();
    if (codeExists && codeExists.id !== d.id) {
      return { message: `Kode ${d.code.trim()} sudah dipakai cabang lain.` };
    }
    const data = { code: d.code.trim(), name: d.name.trim(), address: d.address?.trim() || null };
    if (d.id) {
      await db.orm.public.Branch.where({ id: d.id }).updateFirst(data);
      await recordAudit({ userId: admin.id, action: "UPDATE", tableName: "Branch", recordId: d.id, newValue: data });
    } else {
      const created = await db.orm.public.Branch.create(data);
      await recordAudit({ userId: admin.id, action: "CREATE", tableName: "Branch", recordId: created.id, newValue: data });
    }
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal menyimpan cabang." };
  }
  redirect("/admin/cabang");
}

/** Nonaktifkan cabang (soft delete). */
export async function deactivateBranchAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  try {
    await db.orm.public.Branch.where({ id }).updateFirst({ deletedAt: new Date() });
    await recordAudit({ userId: admin.id, action: "DELETE", tableName: "Branch", recordId: id });
  } catch {
    // best-effort
  }
  redirect("/admin/cabang");
}