"use server";

import { redirect } from "next/navigation";
import { requireNasabah } from "@/lib/dal";
import { requestWithdrawal } from "@/lib/services/withdrawal";
import { updateNasabahProfile, changeNasabahPassword } from "@/lib/services/nasabah";

export type FormState = { message?: string } | undefined;

/** Nasabah mengajukan penarikan (FR-C3). */
export async function requestWithdrawalAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user, profile } = await requireNasabah();
  if (!profile) return { message: "Profil belum dibuat — hubungi admin." };
  try {
    await requestWithdrawal({
      nasabahUserId: user.id,
      amount: String(formData.get("amount") ?? ""),
      method: formData.get("method") === "TRANSFER" ? "TRANSFER" : "CASH",
      note: String(formData.get("note") ?? ""),
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal mengajukan penarikan." };
  }
  redirect("/portal/tarik");
}

/** Edit profil dasar (nama, alamat, rekening). */
export async function updateProfileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user } = await requireNasabah();
  try {
    await updateNasabahProfile({
      userId: user.id,
      name: String(formData.get("name") ?? ""),
      address: String(formData.get("address") ?? ""),
      bankName: String(formData.get("bankName") ?? ""),
      bankAccountNo: String(formData.get("bankAccountNo") ?? ""),
      defaultMethod: formData.get("defaultMethod") === "TRANSFER" ? "TRANSFER" : "CASH",
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal menyimpan profil." };
  }
  redirect("/portal/profil");
}

/** Ganti kata sandi (verifikasi sandi lama). */
export async function changePasswordAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user } = await requireNasabah();
  try {
    await changeNasabahPassword({
      userId: user.id,
      currentPassword: String(formData.get("currentPassword") ?? ""),
      newPassword: String(formData.get("newPassword") ?? ""),
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal mengganti kata sandi." };
  }
  redirect("/portal/profil");
}