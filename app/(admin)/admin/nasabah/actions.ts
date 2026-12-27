"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/dal";
import {
  registerNasabah,
  setNasabahStatus,
  resetNasabahPassword,
} from "@/lib/services/nasabah";

export type FormState = { message?: string } | undefined;

/** Pendaftaran Nasabah oleh Admin (FR-A2). */
export async function registerAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  let profileUserId: string;
  try {
    const { profile } = await registerNasabah({
      name: String(formData.get("name") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      nik: String(formData.get("nik") ?? ""),
      address: String(formData.get("address") ?? ""),
      kecamatan: String(formData.get("kecamatan") ?? ""),
      bankName: String(formData.get("bankName") ?? ""),
      bankAccountNo: String(formData.get("bankAccountNo") ?? ""),
      defaultMethod: formData.get("defaultMethod") === "TRANSFER" ? "TRANSFER" : "CASH",
      accountNo: String(formData.get("accountNo") ?? ""),
      adminId: admin.id,
    });
    profileUserId = profile.userId;
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal mendaftarkan nasabah." };
  }
  // redirect di luar try/catch agar NEXT_REDIRECT tidak tertelan.
  redirect(`/admin/nasabah/${profileUserId}`);
}

/** Aktifasi / nonaktifasi akun. */
export async function setStatusAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const userId = String(formData.get("userId") ?? "");
  try {
    await setNasabahStatus({
      userId,
      status: formData.get("status") === "INACTIVE" ? "INACTIVE" : "ACTIVE",
      adminId: admin.id,
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal mengubah status." };
  }
  redirect(`/admin/nasabah/${userId}`);
}

/** Reset kata sandi nasabah. */
export async function resetPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const userId = String(formData.get("userId") ?? "");
  try {
    await resetNasabahPassword({
      userId,
      newPassword: String(formData.get("newPassword") ?? ""),
      adminId: admin.id,
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal reset kata sandi." };
  }
  redirect(`/admin/nasabah/${userId}`);
}