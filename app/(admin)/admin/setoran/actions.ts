"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { createDeposit, reverseDeposit, type DepositItemInput } from "@/lib/services/deposit";

export type FormState = { message?: string } | undefined;

const weightLike = z.union([z.string(), z.number()]);
const ItemsSchema = z.array(
  z.object({
    categoryId: z.string().min(1, "Kategori wajib dipilih"),
    weightKg: weightLike,
    discountPct: weightLike.optional(),
    conditionNote: z.string().optional(),
  }),
).min(1, "Minimal satu item");

const PayloadSchema = z.object({ items: ItemsSchema });

function parsePayload(raw: string): { items: DepositItemInput[] } | { message: string } {
  try {
    const json = JSON.parse(raw || "{}");
    const parsed = PayloadSchema.safeParse(json);
    if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Item tidak valid." };
    return { items: parsed.data.items };
  } catch {
    return { message: "Payload item tidak terbaca." };
  }
}

/** Simpan setoran multi-item (FR-C1) → redirect ke struk. */
export async function createDepositAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const nasabahId = String(formData.get("nasabahId") ?? "");
  if (!nasabahId) return { message: "Nasabah wajib dipilih." };

  const payload = parsePayload(String(formData.get("payload") ?? ""));
  if ("message" in payload) return { message: payload.message };

  let strukUrl: string;
  try {
    const adminRow = await db.orm.public.User.where({ id: admin.id }).first();
    const deposit = await createDeposit({
      nasabahUserId: nasabahId,
      items: payload.items,
      adminId: admin.id,
      note: String(formData.get("note") ?? ""),
      branchId: adminRow?.branchId ?? null,
      channel: formData.get("channel") === "PICKUP" ? "PICKUP" : "DROP_OFF",
      pickupRequestId: String(formData.get("pickupRequestId") ?? "") || null,
    });
    strukUrl = `/admin/setoran/${deposit.id}/struk`;
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal menyimpan setoran." };
  }
  // redirect di luar try/catch agar NEXT_REDIRECT tidak tertelan.
  redirect(strukUrl);
}

/** Koreksi setoran via reversal (FR-C2) → redirect ke detail. */
export async function reverseDepositAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const transactionId = String(formData.get("transactionId") ?? "");
  const reason = String(formData.get("reason") ?? "");

  const payload = parsePayload(String(formData.get("payload") ?? ""));
  if ("message" in payload) return { message: payload.message };

  try {
    await reverseDeposit({
      transactionId,
      adminId: admin.id,
      reason,
      items: payload.items,
      note: String(formData.get("note") ?? ""),
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal mengkoreksi setoran." };
  }
  redirect(`/admin/setoran/${transactionId}`);
}