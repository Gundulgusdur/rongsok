"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/dal";
import { createRole, updateRole, deleteRole } from "@/lib/roles";

export type FormState = { message?: string } | undefined;

function msg(e: unknown, fallback: string) {
  return e instanceof Error ? e.message : fallback;
}

/** Buat role baru. */
export async function createRoleAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("roles");
  try {
    await createRole({
      name: String(formData.get("name") ?? ""),
      label: String(formData.get("label") ?? ""),
      area: formData.get("area") === "PORTAL" ? "PORTAL" : "ADMIN",
      permissions: formData.getAll("perm").map(String),
      adminId: admin.id,
    });
  } catch (e) {
    return { message: msg(e, "Gagal membuat role.") };
  }
  redirect("/admin/roles");
}

/** Edit role (rename ikut memperbarui akun yang memakai). */
export async function updateRoleAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("roles");
  try {
    await updateRole({
      id: String(formData.get("id") ?? ""),
      name: String(formData.get("name") ?? ""),
      label: String(formData.get("label") ?? ""),
      area: formData.get("area") === "PORTAL" ? "PORTAL" : "ADMIN",
      permissions: formData.getAll("perm").map(String),
      adminId: admin.id,
    });
  } catch (e) {
    return { message: msg(e, "Gagal menyimpan role.") };
  }
  redirect("/admin/roles");
}

/** Hapus role (soft delete; digagal bila dipakai akun / role sistem). */
export async function deleteRoleAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin("roles");
  try {
    await deleteRole({ id: String(formData.get("id") ?? ""), adminId: admin.id });
  } catch (e) {
    return { message: msg(e, "Gagal menghapus role.") };
  }
  redirect("/admin/roles");
}
