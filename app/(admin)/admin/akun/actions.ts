"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/dal";
import {
  createAkun,
  updateAkun,
  resetAkunPassword,
  softDeleteAkun,
  type AkunStatus,
} from "@/lib/services/akun";

export type FormState = { message?: string } | undefined;

function msg(e: unknown, fallback: string) {
  return e instanceof Error ? e.message : fallback;
}

/** Buat akun Admin / Nasabah. */
export async function createAkunAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  let userId: string;
  try {
    const { user } = await createAkun({
      role: formData.get("role") === "NASABAH" ? "NASABAH" : "ADMIN",
      name: String(formData.get("name") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      branchId: String(formData.get("branchId") ?? ""),
      adminId: admin.id,
    });
    userId = user.id;
  } catch (e) {
    return { message: msg(e, "Gagal membuat akun.") };
  }
  // redirect di luar try/catch agar NEXT_REDIRECT tidak tertelan.
  redirect(`/admin/akun/${userId}`);
}

/** Edit data akun (nama, WA, email, role, cabang, status). */
export async function updateAkunAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  try {
    await updateAkun({
      userId: String(formData.get("userId") ?? ""),
      currentAdminId: admin.id,
      name: String(formData.get("name") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      email: String(formData.get("email") ?? ""),
      role: formData.get("role") === "NASABAH" ? "NASABAH" : "ADMIN",
      branchId: String(formData.get("branchId") ?? ""),
      status: (["ACTIVE", "INACTIVE", "PENDING"] as const).includes(
        String(formData.get("status")) as AkunStatus,
      )
        ? (String(formData.get("status")) as AkunStatus)
        : undefined,
    });
  } catch (e) {
    return { message: msg(e, "Gagal menyimpan perubahan.") };
  }
  redirect(`/admin/akun/${String(formData.get("userId") ?? "")}`);
}

/** Reset kata sandi. */
export async function resetPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  try {
    await resetAkunPassword({
      userId: String(formData.get("userId") ?? ""),
      newPassword: String(formData.get("newPassword") ?? ""),
      adminId: admin.id,
    });
  } catch (e) {
    return { message: msg(e, "Gagal reset kata sandi.") };
  }
  redirect(`/admin/akun/${String(formData.get("userId") ?? "")}`);
}

/** Nonaktifkan permanen (soft delete). */
export async function deleteAkunAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  try {
    await softDeleteAkun({
      userId: String(formData.get("userId") ?? ""),
      currentAdminId: admin.id,
    });
  } catch (e) {
    return { message: msg(e, "Gagal menonaktifkan akun.") };
  }
  redirect("/admin/akun");
}
