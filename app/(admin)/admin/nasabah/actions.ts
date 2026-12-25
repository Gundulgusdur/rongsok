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
  try {
    const { profile } = await registerNasabah({
      name: String(formData.get("name") ?? ""),
      phone: String(formData.get("phone") ?? ""),
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
      nik: String(formData.get("nik") ?? ""),
      address: String(formData.get("address") ?? ""),
      bankName: String(formData.get("bankName") ?? ""),
      bankAccountNo: String(formData.get("bankAccountNo") ?? ""),
      defaultMethod: formData.get("defaultMethod") === "TRANSFER" ? "TRANSFER" : "CASH",
      accountNo: String(formData.get("accountNo") ?? ""),
      adminId: admin.id,
    });
    redirect(`/admin/nasabah/${profile.userId}`);
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal mendaftarkan nasabah." };
  }
}

/** Aktifasi / nonaktifasi akun. */
export async function setStatusAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  try {
    await setNasabahStatus({
      userId: String(formData.get("userId") ?? ""),
      status: formData.get("status") === "INACTIVE" ? "INACTIVE" : "ACTIVE",
      adminId: admin.id,
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal mengubah status." };
  }
  redirect(`/admin/nasabah/${String(formData.get("userId") ?? "")}`);
}

/** Reset kata sandi nasabah. */
export async function resetPasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  try {
    await resetNasabahPassword({
      userId: String(formData.get("userId") ?? ""),
      newPassword: String(formData.get("newPassword") ?? ""),
      adminId: admin.id,
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal reset kata sandi." };
  }
  redirect(`/admin/nasabah/${String(formData.get("userId") ?? "")}`);
}