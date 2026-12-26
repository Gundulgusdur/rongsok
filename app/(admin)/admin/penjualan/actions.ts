"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import {
  createShipment,
  reconcileShipment,
  createInvoice,
  recordPayment,
  saveOfftaker,
} from "@/lib/services/sales";

export type FormState = { message?: string } | undefined;

const ItemsSchema = z.array(
  z.object({
    inventoryItemId: z.string().min(1),
    bags: z.union([z.string(), z.number()]).optional(),
    netWeightKg: z.union([z.string(), z.number()]),
  }),
).min(1, "Minimal satu muatan");

/** Surat jalan & manifest (FR-F2/F3). */
export async function createShipmentAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  let items: z.infer<typeof ItemsSchema>;
  try {
    const parsed = ItemsSchema.safeParse(JSON.parse(String(formData.get("items") ?? "[]")));
    if (!parsed.success) return { message: parsed.error.issues[0]?.message ?? "Muatan tidak valid." };
    items = parsed.data;
  } catch {
    return { message: "Data muatan tidak terbaca." };
  }

  let shipmentUrl: string;
  try {
    const adminRow = await db.orm.public.User.where({ id: admin.id }).first();
    const shipment = await createShipment({
      offtakerId: String(formData.get("offtakerId") ?? ""),
      sentDate: formData.get("sentDate") ? new Date(String(formData.get("sentDate"))) : undefined,
      items: items.map((i) => ({
        inventoryItemId: i.inventoryItemId,
        bags: i.bags,
        netWeightKg: i.netWeightKg,
      })),
      freightCost: String(formData.get("freightCost") ?? "0"),
      freePickup: formData.get("freePickup") === "on",
      notes: String(formData.get("notes") ?? ""),
      adminId: admin.id,
      branchId: adminRow?.branchId ?? null,
    });
    shipmentUrl = `/admin/penjualan/${shipment.id}`;
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal membuat surat jalan." };
  }
  // redirect di luar try/catch agar NEXT_REDIRECT tidak tertelan.
  redirect(shipmentUrl);
}

/** Rekonsiliasi timbangan & QC offtaker (FR-F4). */
export async function reconcileAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  try {
    await reconcileShipment({
      shipmentId: String(formData.get("shipmentId") ?? ""),
      receivedWeightKg: String(formData.get("receivedWeightKg") ?? "0"),
      qcDeduction: String(formData.get("qcDeduction") ?? "0"),
      status: formData.get("status") === "RECONCILED" ? "RECONCILED" : "RECEIVED",
      notes: String(formData.get("notes") ?? ""),
      adminId: admin.id,
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal merekonsiliasi." };
  }
  redirect(`/admin/penjualan/${String(formData.get("shipmentId") ?? "")}`);
}

/** Terbitkan faktur final setelah rekonsiliasi. */
export async function createInvoiceAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const shipmentId = String(formData.get("shipmentId") ?? "");
  let invoiceUrl: string;
  try {
    const invoice = await createInvoice({ shipmentId, adminId: admin.id });
    invoiceUrl = `/admin/penjualan/${shipmentId}?faktur=${invoice.invNo}`;
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal menerbitkan faktur." };
  }
  redirect(invoiceUrl);
}

/** Pembayaran faktur (masuk kas operasional). */
export async function paymentAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const invoiceId = String(formData.get("invoiceId") ?? "");
  try {
    await recordPayment({
      invoiceId,
      amount: String(formData.get("amount") ?? ""),
      method: String(formData.get("method") ?? ""),
      notes: String(formData.get("notes") ?? ""),
      adminId: admin.id,
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal mencatat pembayaran." };
  }
  redirect(`/admin/penjualan/${String(formData.get("shipmentId") ?? "")}`);
}

/** Master offtaker (FR-F1). */
export async function saveOfftakerAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const admin = await requireAdmin();
  const zones = String(formData.get("freePickupZones") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  try {
    await saveOfftaker({
      id: String(formData.get("id") ?? "") || undefined,
      name: String(formData.get("name") ?? ""),
      contactPhone: String(formData.get("contactPhone") ?? ""),
      address: String(formData.get("address") ?? ""),
      qcSpecs: String(formData.get("qcSpecs") ?? ""),
      freePickupZones: zones,
      truckCapacityKg: String(formData.get("truckCapacityKg") ?? ""),
      isActive: formData.get("isActive") === "on",
      adminId: admin.id,
    });
  } catch (e) {
    return { message: e instanceof Error ? e.message : "Gagal menyimpan offtaker." };
  }
  redirect(`/admin/penjualan/offtaker`);
}