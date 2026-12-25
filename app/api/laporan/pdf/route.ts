import { NextRequest } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { requireAdmin } from "@/lib/dal";
import { getPnl } from "@/lib/services/finance";

function parseRange(req: NextRequest): { from: Date; to: Date } {
  const sp = req.nextUrl.searchParams;
  const now = new Date();
  const from = sp.get("from") ? new Date(`${sp.get("from")}T00:00:00`) : new Date(now.getFullYear(), now.getMonth(), 1);
  const to = sp.get("to") ? new Date(`${sp.get("to")}T23:59:59.999`) : new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  return { from, to };
}

const idr = (n: number) => `Rp ${new Intl.NumberFormat("id-ID").format(Math.round(n))}`;
const kg = (n: number) => `${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(n)} kg`;

export async function GET(req: NextRequest) {
  await requireAdmin();
  const { from, to } = parseRange(req);
  const pnl = await getPnl({ from, to });

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);

  const PAGE_W = 595.28;
  const PAGE_H = 841.89;
  const MARGIN = 48;

  let page = pdf.addPage([PAGE_W, PAGE_H]);
  let y = PAGE_H - MARGIN;

  const draw = (text: string, opts?: { f?: typeof font; size?: number; color?: ReturnType<typeof rgb>; indent?: number }) => {
    if (y < MARGIN + 20) {
      page = pdf.addPage([PAGE_W, PAGE_H]);
      y = PAGE_H - MARGIN;
    }
    page.drawText(text, {
      x: MARGIN + (opts?.indent ?? 0),
      y,
      size: opts?.size ?? 10,
      font: opts?.f ?? font,
      color: opts?.color ?? rgb(0.1, 0.1, 0.1),
    });
    y -= (opts?.size ?? 10) + 6;
  };

  draw("BANK SAMPAH — LAPORAN LABA/RUGI", { f: bold, size: 16 });
  draw("PT. Majestic Buana Group — Daur Ulang Plastik", { size: 9, color: rgb(0.45, 0.45, 0.45) });
  y -= 6;
  const periodText = `${from.toLocaleDateString("id-ID")} s/d ${to.toLocaleDateString("id-ID")}`;
  draw(`Periode: ${periodText}`, { size: 10 });
  y -= 8;

  draw("LABA/RUGI RINGKAS", { f: bold, size: 11 });
  draw(`Pendapatan Offtaker: ${idr(pnl.revenue)}`, { indent: 8 });
  draw(`Bahan Baku (setoran): -${idr(pnl.rawCost)}`, { indent: 8 });
  draw(`Consumables & Energi: -${idr(pnl.expenses.consumable + pnl.expenses.energy)}`, { indent: 8 });
  draw(`Tenaga Kerja: -${idr(pnl.expenses.labor)}`, { indent: 8 });
  draw(`Ekspedisi: -${idr(pnl.expenses.freight)}`, { indent: 8 });
  draw(`Sparepart & Lain-lain: -${idr(pnl.expenses.sparepart + pnl.expenses.other)}`, { indent: 8 });
  draw(`MARGIN BERSIH: ${idr(pnl.margin)}`, { f: bold, size: 12 });
  y -= 8;

  draw("OPERASIONAL", { f: bold, size: 11 });
  draw(`Berat terkumpul (setoran): ${kg(pnl.collectedWeightKg)} dalam ${pnl.depositCount} struk`, { indent: 8 });
  draw(`Batch produksi selesai: ${pnl.production.batchCount}`, { indent: 8 });
  draw(`Output cacahan: ${kg(pnl.production.outputKg)}`, { indent: 8 });
  draw(
    `Rendemen rata-rata: ${pnl.production.avgYieldPct === null ? "—" : `${pnl.production.avgYieldPct.toFixed(2)}%`}`,
    { indent: 8 },
  );
  draw(`Berat terkirim ke offtaker: ${kg(pnl.sentWeightKg)}`, { indent: 8 });
  draw(`Margin per kg: ${pnl.marginPerKg === null ? "—" : idr(pnl.marginPerKg) + "/kg"}`, { indent: 8 });
  y -= 8;

  if (pnl.breakdown.length > 0) {
    draw("PER JENIS & WARNA", { f: bold, size: 11 });
    for (const b of pnl.breakdown.slice(0, 25)) {
      draw(
        `${b.name}: penjualan ${kg(b.revenueKg)} = ${idr(b.revenue)}; bahan ${idr(b.rawCost)}; margin ${idr(b.margin)}` +
          (b.marginPerKg !== null ? ` (${idr(b.marginPerKg)}/kg)` : ""),
        { indent: 8, size: 9 },
      );
    }
    if (pnl.breakdown.length > 25) {
      draw(`… dan ${pnl.breakdown.length - 25} kategori lain (lihat Excel).`, { indent: 8, size: 9 });
    }
  }

  y -= 14;
  draw("Dicatat oleh: Bank Sampah ERP", { size: 8, color: rgb(0.5, 0.5, 0.5) });

  const bytes = await pdf.save();
  const filename = `laporan-banksampah-${from.toISOString().slice(0, 10)}_${to.toISOString().slice(0, 10)}.pdf`;
  return new Response(bytes as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}