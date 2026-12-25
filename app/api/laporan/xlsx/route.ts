import { NextRequest } from "next/server";
import ExcelJS from "exceljs";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { getPnl } from "@/lib/services/finance";

function parseRange(req: NextRequest): { from: Date; to: Date } {
  const sp = req.nextUrl.searchParams;
  const now = new Date();
  const from = sp.get("from") ? new Date(`${sp.get("from")}T00:00:00`) : new Date(now.getFullYear(), now.getMonth(), 1);
  const to = sp.get("to") ? new Date(`${sp.get("to")}T23:59:59.999`) : new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  return { from, to };
}

const fmtNum = (v: string | number | null | undefined) => (v === null || v === undefined ? "" : Number(v));

export async function GET(req: NextRequest) {
  await requireAdmin();
  const { from, to } = parseRange(req);

  const [shipments, deposits, expenses, ledgers, invItems, warehouses, users, pnl] = await Promise.all([
    db.orm.public.OfftakerShipment
      .where((s) => and(s.sentDate.gte(from), s.sentDate.lte(to)))
      .all(),
    db.orm.public.DepositTransaction
      .where((t) => and(t.trxDate.gte(from), t.trxDate.lte(to), t.deletedAt.isNull()))
      .orderBy((t) => t.trxDate.asc())
      .all(),
    db.orm.public.CashExpense
      .where((e) => and(e.date.gte(from), e.date.lte(to)))
      .orderBy((e) => e.date.asc())
      .all(),
    db.orm.public.WalletLedger.orderBy((l) => l.createdAt.asc()).limit(5000).all(),
    db.orm.public.InventoryItem
      .where((i) => i.isActive.eq(true))
      .include("category")
      .include("consumable")
      .all(),
    db.orm.public.Warehouse.all(),
    db.orm.public.User.all(),
    getPnl({ from, to }),
  ]);

  const depositIds = deposits.map((d) => d.id);
  const shipmentIds = shipments.map((s) => s.id);
  const [depItems, shipItems, cats] = await Promise.all([
    depositIds.length
      ? db.orm.public.DepositItem.where((i) => i.transactionId.in(depositIds)).all()
      : Promise.resolve([]),
    shipmentIds.length
      ? db.orm.public.ShipmentItem.where((i) => i.shipmentId.in(shipmentIds)).all()
      : Promise.resolve([]),
    db.orm.public.PlasticCategory.all(),
  ]);

  const userMap = new Map(users.map((u) => [u.id, u]));
  const depMap = new Map(deposits.map((d) => [d.id, d]));
  const shipMap = new Map(shipments.map((s) => [s.id, s]));
  const catMap = new Map(cats.map((c) => [c.id, c]));
  const whMap = new Map(warehouses.map((w) => [w.id, w.code]));
  const offtakers = await db.orm.public.Offtaker.all();
  const offtakerMap = new Map(offtakers.map((o) => [o.id, o]));
  const profileUser = (userId: string) => userMap.get(userId)?.name ?? userId;

  const wb = new ExcelJS.Workbook();
  wb.creator = "Bank Sampah ERP";
  wb.created = new Date();

  const headerStyle = { font: { bold: true, color: { argb: "FFFFFFFF" } }, fill: { type: "pattern" as const, pattern: "solid" as const, fgColor: { argb: "FF059669" } } };

  // ---- Sheet: Setoran ----
  const wsSetor = wb.addWorksheet("Setoran");
  wsSetor.columns = [
    { header: "No. Struk", key: "trxNo", width: 20 },
    { header: "Tanggal", key: "tanggal", width: 18 },
    { header: "Nasabah", key: "nasabah", width: 22 },
    { header: "Kategori", key: "kategori", width: 32 },
    { header: "Berat (kg)", key: "berat", width: 10 },
    { header: "Harga/kg (Rp)", key: "harga", width: 13 },
    { header: "Potongan (%)", key: "potongan", width: 12 },
    { header: "Subtotal (Rp)", key: "subtotal", width: 14 },
  ];
  wsSetor.getRow(1).eachCell((c) => Object.assign(c, headerStyle));
  for (const it of depItems) {
    const d = depMap.get(it.transactionId);
    wsSetor.addRow({
      trxNo: d?.trxNo ?? "",
      tanggal: d ? d.trxDate.toISOString().slice(0, 16).replace("T", " ") : "",
      nasabah: d ? profileUser(d.nasabahId) : "",
      kategori: catMap.get(it.categoryId)?.name ?? "",
      berat: fmtNum(it.weightKg),
      harga: fmtNum(it.unitPrice),
      potongan: fmtNum(it.discountPct),
      subtotal: fmtNum(it.subtotal),
    });
  }

  // ---- Sheet: Pengiriman ----
  const wsKirim = wb.addWorksheet("Pengiriman");
  wsKirim.columns = [
    { header: "No. SJ", key: "sj", width: 20 },
    { header: "Tanggal", key: "tanggal", width: 18 },
    { header: "Offtaker", key: "offtaker", width: 24 },
    { header: "Kategori", key: "kategori", width: 32 },
    { header: "Lot", key: "lot", width: 12 },
    { header: "Karung", key: "karung", width: 8 },
    { header: "Berat (kg)", key: "berat", width: 10 },
    { header: "Harga/kg (Rp)", key: "harga", width: 13 },
    { header: "Subtotal (Rp)", key: "subtotal", width: 14 },
  ];
  wsKirim.getRow(1).eachCell((c) => Object.assign(c, headerStyle));
  for (const it of shipItems) {
    const s = shipMap.get(it.shipmentId);
    wsKirim.addRow({
      sj: s?.sjNo ?? "",
      tanggal: s ? s.sentDate.toISOString().slice(0, 16).replace("T", " ") : "",
      offtaker: s ? offtakerMap.get(s.offtakerId)?.name ?? "" : "",
      kategori: catMap.get(it.categoryId)?.name ?? "",
      lot: it.lotNo ?? "",
      karung: it.bags ?? "",
      berat: fmtNum(it.netWeightKg),
      harga: fmtNum(it.unitPrice),
      subtotal: fmtNum(it.subtotal),
    });
  }

  // ---- Sheet: Saldo (ledger) ----
  const wsSaldo = wb.addWorksheet("Saldo");
  wsSaldo.columns = [
    { header: "Waktu", key: "waktu", width: 18 },
    { header: "Nasabah", key: "nasabah", width: 22 },
    { header: "Tipe", key: "tipe", width: 10 },
    { header: "Ref", key: "ref", width: 14 },
    { header: "Nominal (Rp)", key: "nominal", width: 14 },
    { header: "Saldo Setelah (Rp)", key: "saldo", width: 18 },
    { header: "Keterangan", key: "ket", width: 30 },
  ];
  wsSaldo.getRow(1).eachCell((c) => Object.assign(c, headerStyle));
  for (const l of ledgers) {
    wsSaldo.addRow({
      waktu: l.createdAt.toISOString().slice(0, 16).replace("T", " "),
      nasabah: profileUser(l.nasabahId),
      tipe: l.type,
      ref: l.refType,
      nominal: fmtNum(l.amount),
      saldo: fmtNum(l.balanceAfter),
      ket: l.reason ?? l.note ?? "",
    });
  }

  // ---- Sheet: Pengeluaran ----
  const wsEksp = wb.addWorksheet("Pengeluaran");
  wsEksp.columns = [
    { header: "Tanggal", key: "tanggal", width: 14 },
    { header: "Jenis", key: "jenis", width: 14 },
    { header: "Nominal (Rp)", key: "nominal", width: 14 },
    { header: "Catatan", key: "catatan", width: 40 },
  ];
  wsEksp.getRow(1).eachCell((c) => Object.assign(c, headerStyle));
  for (const e of expenses) {
    wsEksp.addRow({
      tanggal: e.date.toISOString().slice(0, 10),
      jenis: e.expenseType,
      nominal: fmtNum(e.amount),
      catatan: e.notes ?? "",
    });
  }

  // ---- Sheet: Inventori ----
  const wsInv = wb.addWorksheet("Inventori");
  wsInv.columns = [
    { header: "Gudang", key: "wh", width: 10 },
    { header: "Item", key: "item", width: 36 },
    { header: "Unit", key: "unit", width: 8 },
    { header: "Saldo", key: "saldo", width: 12 },
  ];
  wsInv.getRow(1).eachCell((c) => Object.assign(c, headerStyle));
  for (const i of invItems) {
    wsInv.addRow({
      wh: whMap.get(i.warehouseId) ?? "",
      item: i.consumable?.name ?? i.category?.name ?? (i.lotNo ? `Lot ${i.lotNo}` : "(item)"),
      unit: i.unit,
      saldo: fmtNum(i.quantity),
    });
  }

  // ---- Sheet: Laba Rugi ----
  const wsLr = wb.addWorksheet("LabaRugi");
  wsLr.columns = [
    { header: "Uraian", key: "uraian", width: 40 },
    { header: "Nilai", key: "nilai", width: 18 },
  ];
  wsLr.addRow({ uraian: `Periode ${from.toISOString().slice(0, 10)} s/d ${to.toISOString().slice(0, 10)}`, nilai: "" });
  const lrRows: Array<[string, number | string]> = [
    ["Pendapatan Offtaker", pnl.revenue],
    ["Bahan Baku (setoran)", -pnl.rawCost],
    ["Consumables & Energi", -(pnl.expenses.consumable + pnl.expenses.energy)],
    ["Tenaga Kerja", -pnl.expenses.labor],
    ["Ekspedisi", -pnl.expenses.freight],
    ["Sparepart & Lain-lain", -(pnl.expenses.sparepart + pnl.expenses.other)],
    ["MARGIN BERSIH", pnl.margin],
    ["Berat terkirim (kg)", pnl.sentWeightKg],
    ["Margin per kg (Rp)", pnl.marginPerKg ?? ""],
  ];
  for (const [uraian, nilai] of lrRows) wsLr.addRow({ uraian, nilai });
  wsLr.addRow({ uraian: "", nilai: "" });
  wsLr.addRow({ uraian: "— Per Jenis & Warna —", nilai: "" });
  for (const b of pnl.breakdown) {
    wsLr.addRow({
      uraian: `${b.name}: pendapatan ${b.revenue} / bahan ${b.rawCost} / margin ${b.margin} (${b.marginPerKg ?? "—"}/kg)`,
      nilai: b.revenueKg,
    });
  }

  const buf = await wb.xlsx.writeBuffer();
  const filename = `laporan-banksampah-${from.toISOString().slice(0, 10)}_${to.toISOString().slice(0, 10)}.xlsx`;
  return new Response(new Uint8Array(buf), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}