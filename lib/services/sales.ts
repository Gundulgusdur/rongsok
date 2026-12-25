import "server-only";
import { db } from "@/prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { nextTrxNoInTx } from "@/lib/trx-no";
import { recordAudit } from "@/lib/audit";
import { fmt2 } from "./deposit";
import { addMovement, WAREHOUSES } from "./inventory";

const round2 = (n: number) => Math.round(n * 100) / 100;

export type ShipmentItemInput = {
  inventoryItemId: string;
  bags?: number | string;
  netWeightKg: number | string;
};

/**
 * Surat jalan / manifest pengiriman (FR-F2): muatan lot WH-FG, validasi
 * kapasitas armada, kalkulator biaya ekspedisi per kg (FR-F3), snapshot
 * harga jual, dan mutasi keluar FG.
 */
export async function createShipment(params: {
  offtakerId: string;
  sentDate?: Date;
  items: ShipmentItemInput[];
  freightCost?: number | string;
  freePickup?: boolean;
  notes?: string;
  adminId?: string;
  branchId?: string | null;
}) {
  return db.transaction(async (tx) => {
    const offtaker = await tx.orm.public.Offtaker.where({ id: params.offtakerId }).first();
    if (!offtaker) throw new Error("Offtaker tidak ditemukan.");
    if (!params.items?.length) throw new Error("Minimal satu item muatan.");

    const wh = await tx.orm.public.Warehouse.where({ code: WAREHOUSES.FG }).first();
    if (!wh) throw new Error("Gudang WH-FG tidak ditemukan.");

    let sentWeight = 0;
    type ShipmentRow = {
      item: { id: string; lotNo: string | null };
      categoryId: string;
      unitPrice: number;
      net: number;
      bags: number | null;
      lotNo: string | null;
    };
    const rows: ShipmentRow[] = [];

    for (const it of params.items) {
      const item = await tx.orm.public.InventoryItem
        .where({ id: it.inventoryItemId })
        .forUpdate()
        .first();
      if (!item || item.warehouseId !== wh.id) {
        throw new Error("Item muatan harus lot barang jadi di WH-FG.");
      }
      const net = round2(Number(it.netWeightKg));
      if (!Number.isFinite(net) || net <= 0) throw new Error("Berat bersih tidak valid.");
      if (net > Number(item.quantity) + 0.005) {
        throw new Error(
          `Stok lot ${item.lotNo ?? "(tanpa lot)"} hanya ${fmt2(Number(item.quantity))} kg.`,
        );
      }
      if (!item.categoryId) throw new Error("Lot tanpa kategori — tidak bisa dijual.");

      // Snapshot harga jual aktif kategori (FR-F1/F2)
      const price = await tx.orm.public.PriceHistory
        .where((p) => and(p.categoryId.eq(item.categoryId!), p.effectiveFrom.lte(new Date())))
        .orderBy((p) => p.effectiveFrom.desc())
        .first();
      const unitPrice = price ? Number(price.sellPricePerKg) : 0;

      sentWeight += net;
      rows.push({
        item,
        categoryId: item.categoryId,
        unitPrice,
        net,
        bags: it.bags ? Number(it.bags) : null,
        lotNo: item.lotNo,
      });
    }

    // Validasi kapasitas armada (FR-F2)
    const capacity = offtaker.truckCapacityKg ? Number(offtaker.truckCapacityKg) : null;
    if (capacity && sentWeight > capacity) {
      throw new Error(
        `Muatan ${fmt2(sentWeight)} kg melebihi kapasitas armada ${offtaker.name}: ${fmt2(capacity)} kg.`,
      );
    }

    // Kalkulator ekspedisi per kg (FR-F3): 0 bila gratis jemput
    const freightCost = round2(Number(params.freightCost ?? 0));
    const freightPerKg =
      params.freePickup || sentWeight <= 0 || freightCost <= 0 ? 0 : round2(freightCost / sentWeight);

    const sjNo = await nextTrxNoInTx(tx, "SJ");
    const shipment = await tx.orm.public.OfftakerShipment.create({
      sjNo,
      offtakerId: offtaker.id,
      sentDate: params.sentDate ?? new Date(),
      truckCapacityKg: offtaker.truckCapacityKg,
      freightCost: fmt2(freightCost),
      freightPerKg: fmt2(freightPerKg),
      sentWeightKg: fmt2(sentWeight),
      qcDeduction: "0",
      status: "DISPATCHED",
      notes: params.notes?.trim() || null,
      branchId: params.branchId ?? null,
    });

    for (const r of rows) {
      await tx.orm.public.ShipmentItem.create({
        shipmentId: shipment.id,
        inventoryItemId: r.item.id,
        categoryId: r.categoryId,
        lotNo: r.lotNo,
        bags: r.bags,
        netWeightKg: fmt2(r.net),
        unitPrice: fmt2(r.unitPrice),
        subtotal: fmt2(r.net * r.unitPrice),
      });
      await addMovement(
        { itemId: r.item.id, refType: "SHIPMENT", refId: shipment.id, quantity: -r.net, userId: params.adminId },
        tx,
      );
    }

    await recordAudit(
      {
        userId: params.adminId ?? null,
        action: "CREATE",
        tableName: "OfftakerShipment",
        recordId: shipment.id,
        newValue: { sjNo, offtaker: offtaker.name, sentWeightKg: fmt2(sentWeight), freightPerKg: fmt2(freightPerKg) },
      },
      tx,
    );
    return shipment;
  });
}

/** Rekonsiliasi timbangan & QC offtaker (FR-F4). */
export async function reconcileShipment(params: {
  shipmentId: string;
  receivedWeightKg: number | string;
  qcDeduction: number | string;
  status: "RECEIVED" | "RECONCILED";
  notes?: string;
  adminId?: string;
}) {
  const received = round2(Number(params.receivedWeightKg));
  const deduction = round2(Number(params.qcDeduction ?? 0));
  if (!Number.isFinite(received) || received < 0) throw new Error("Berat terima tidak valid.");
  if (!Number.isFinite(deduction) || deduction < 0) throw new Error("Potongan QC tidak valid.");

  const updated = await db.orm.public.OfftakerShipment
    .where({ id: params.shipmentId })
    .updateFirst({
      receivedWeightKg: fmt2(received),
      qcDeduction: fmt2(deduction),
      status: params.status,
      notes: params.notes?.trim() || null,
    });

  await recordAudit({
    userId: params.adminId ?? null,
    action: "UPDATE",
    tableName: "OfftakerShipment",
    recordId: params.shipmentId,
    newValue: { receivedWeightKg: fmt2(received), qcDeduction: fmt2(deduction), status: params.status },
  });
  return updated;
}

/**
 * Faktur final setelah rekonsiliasi: total = Σ subtotal item × (berat tertagih /
 * berat kirim), sehingga piutang sesuai pembayaran riil (FR-F4).
 */
export async function createInvoice(params: { shipmentId: string; adminId?: string }) {
  return db.transaction(async (tx) => {
    const shipment = await tx.orm.public.OfftakerShipment
      .where({ id: params.shipmentId })
      .forUpdate()
      .first();
    if (!shipment) throw new Error("Pengiriman tidak ditemukan.");
    if (shipment.receivedWeightKg === null) {
      throw new Error("Rekonsiliasi dulu (isi berat terima offtaker) sebelum menerbitkan faktur.");
    }

    const items = await tx.orm.public.ShipmentItem
      .where({ shipmentId: shipment.id })
      .all();
    const subtotalSum = items.reduce((s, i) => s + Number(i.subtotal ?? 0), 0);

    const received = Number(shipment.receivedWeightKg);
    const billed = received - Number(shipment.qcDeduction);
    const sent = Number(shipment.sentWeightKg);
    const ratio = sent > 0 ? Math.max(0, billed / sent) : 1;
    const total = round2(subtotalSum * ratio);

    const invNo = await nextTrxNoInTx(tx, "INV");
    const invoice = await tx.orm.public.Invoice.create({
      invNo,
      offtakerId: shipment.offtakerId,
      shipmentId: shipment.id,
      issuedDate: new Date(),
      totalAmount: fmt2(total),
      status: "SENT",
      paidAmount: "0",
    });

    await tx.orm.public.OfftakerShipment
      .where({ id: shipment.id })
      .updateFirst({ status: "INVOICED" });

    await recordAudit(
      {
        userId: params.adminId ?? null,
        action: "CREATE",
        tableName: "Invoice",
        recordId: invoice.id,
        newValue: { invNo, total: fmt2(total), ratio: ratio.toFixed(4) },
      },
      tx,
    );
    return invoice;
  });
}

/** Pembayaran faktur (masuk kas operasional). */
export async function recordPayment(params: {
  invoiceId: string;
  amount: number | string;
  method?: string;
  receivedDate?: Date;
  notes?: string;
  adminId?: string;
}) {
  const amount = round2(Number(params.amount));
  if (!Number.isFinite(amount) || amount <= 0) throw new Error("Nominal pembayaran tidak valid.");

  return db.transaction(async (tx) => {
    const invoice = await tx.orm.public.Invoice
      .where({ id: params.invoiceId })
      .forUpdate()
      .first();
    if (!invoice) throw new Error("Faktur tidak ditemukan.");

    const paidBefore = Number(invoice.paidAmount);
    const paid = round2(paidBefore + amount);
    const total = Number(invoice.totalAmount);
    const fullyPaid = paid >= total - 0.005;

    await tx.orm.public.Payment.create({
      invoiceId: invoice.id,
      receivedDate: params.receivedDate ?? new Date(),
      amount: fmt2(amount),
      method: params.method ?? null,
      notes: params.notes?.trim() || null,
    });
    await tx.orm.public.Invoice
      .where({ id: invoice.id })
      .updateFirst({
        paidAmount: fmt2(paid),
        status: fullyPaid ? "PAID" : invoice.status,
        paymentDate: fullyPaid ? (params.receivedDate ?? new Date()) : invoice.paymentDate,
      });

    await recordAudit(
      {
        userId: params.adminId ?? null,
        action: "CREATE",
        tableName: "Payment",
        recordId: invoice.id,
        newValue: { invNo: invoice.invNo, amount: fmt2(amount), paid, total: fmt2(total) },
      },
      tx,
    );
    return { paid, total, fullyPaid };
  });
}

/** CRUD master offtaker (FR-F1). */
export async function saveOfftaker(params: {
  id?: string;
  name: string;
  contactPhone?: string;
  address?: string;
  qcSpecs?: string;
  freePickupZones?: string[];
  truckCapacityKg?: number | string;
  isActive?: boolean;
  adminId?: string;
}) {
  const capacity = params.truckCapacityKg ? Number(params.truckCapacityKg) : null;
  const data = {
    name: params.name.trim(),
    contactPhone: params.contactPhone?.trim() || null,
    address: params.address?.trim() || null,
    qcSpecs: params.qcSpecs?.trim() || null,
    freePickupZones: params.freePickupZones ?? [],
    truckCapacityKg: capacity !== null && Number.isFinite(capacity) ? fmt2(capacity) : null,
    isActive: params.isActive ?? true,
  };

  if (params.id) {
    const before = await db.orm.public.Offtaker.where({ id: params.id }).first();
    const updated = await db.orm.public.Offtaker.where({ id: params.id }).updateFirst(data);
    await recordAudit({
      userId: params.adminId ?? null,
      action: "UPDATE",
      tableName: "Offtaker",
      recordId: params.id,
      oldValue: before ? { name: before.name } : null,
      newValue: { name: data.name },
    });
    return updated;
  }

  const created = await db.orm.public.Offtaker.create(data);
  await recordAudit({
    userId: params.adminId ?? null,
    action: "CREATE",
    tableName: "Offtaker",
    recordId: created.id,
    newValue: { name: data.name },
  });
  return created;
}