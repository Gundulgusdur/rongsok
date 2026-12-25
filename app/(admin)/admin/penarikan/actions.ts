"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/dal";
import { setWithdrawalStatus } from "@/lib/services/withdrawal";
import { saveUpload } from "@/lib/services/upload";

export type FormState = { message?: string } | undefined;

/** DIAJUKAN → DIPROSES. */
export async function processWithdrawalAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  try {
    await setWithdrawalStatus({ id, status: "DIPROSES", adminId: admin.id });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal memproses." };
  }
  redirect("/admin/penarikan");
}

/** DIPROSES → SELESAI (opsional unggah bukti transfer/kwitansi). */
export async function completeWithdrawalAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  try {
    const proofUrl = await saveUpload(formData.get("proof") as File | null, "penarikan");
    await setWithdrawalStatus({
      id,
      status: "SELESAI",
      adminId: admin.id,
      proofUrl,
      note: String(formData.get("note") ?? ""),
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal menyelesaikan." };
  }
  redirect("/admin/penarikan");
}

/** DIAJUKAN/DIPROSES → DITOLAK (alasan). */
export async function rejectWithdrawalAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  try {
    await setWithdrawalStatus({
      id,
      status: "DITOLAK",
      adminId: admin.id,
      rejectNote: String(formData.get("rejectNote") ?? ""),
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal menolak." };
  }
  redirect("/admin/penarikan");
}