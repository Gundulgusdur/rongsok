"use server";

import { redirect } from "next/navigation";
import { requireNasabah } from "@/lib/dal";
import { db } from "@/prisma/db";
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
      kecamatan: String(formData.get("kecamatan") ?? ""),
      bankName: String(formData.get("bankName") ?? ""),
      bankAccountNo: String(formData.get("bankAccountNo") ?? ""),
      defaultMethod: formData.get("defaultMethod") === "TRANSFER" ? "TRANSFER" : "CASH",
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal menyimpan profil." };
  }
  redirect("/portal/profil");
}

/** Ajukan penjemputan sampah (FR-C4). */
export async function requestPickupAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const { user } = await requireNasabah();
  const weight = Number(String(formData.get("estimatedWeightKg") ?? ""));
  const address = String(formData.get("pickupAddress") ?? "");
  if (!Number.isFinite(weight) || weight <= 0) return { message: "Estimasi berat tidak valid." };
  if (!address.trim()) return { message: "Alamat penjemputan wajib diisi." };

  try {
    await db.orm.public.PickupRequest.create({
      nasabahId: user.id,
      estimatedWeightKg: weight.toFixed(2),
      pickupAddress: address.trim(),
      note: String(formData.get("note") ?? "").trim() || null,
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal mengajukan penjemputan." };
  }
  redirect("/portal/jemput");
}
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