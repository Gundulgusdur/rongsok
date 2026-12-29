import { requireAdmin } from "@/lib/dal";
import { getCashPosition, getPnl } from "@/lib/services/finance";
import { formatIDR, formatKg } from "@/lib/format";
import { PageHeader, Card, Table, Th, Td, EmptyRow, SecondaryButton } from "@/components/ui";
import { TermHint } from "@/components/TermHint";
import Link from "next/link";

export const metadata = { title: "Keuangan" };

function monthRange(): { from: Date; to: Date } {
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth(), 1);
  const to = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  return { from, to };
}

export default async function KeuanganPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  await requireAdmin("keuangan");
  const sp = await searchParams;
  const def = monthRange();
  const from = sp.from ? new Date(`${sp.from}T00:00:00`) : def.from;
  const to = sp.to ? new Date(`${sp.to}T23:59:59.999`) : def.to;

  const [cash, pnl] = await Promise.all([getCashPosition(), getPnl({ from, to })]);

  const periodLabel = `${from.toLocaleDateString("id-ID")} â€“ ${to.toLocaleDateString("id-ID")}`;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Keuangan & Margin"
        description="Kas operasional vs dana titipan nasabah, Laba/Rugi per jenis & warna, margin per kg."
        action={
          <Link href="/admin/laporan">
            <SecondaryButton>ðŸ“ˆ Laporan & Ekspor</SecondaryButton>
          </Link>
        }
      />

      {/* FR-H1: kas operasional vs liabilitas saldo nasabah */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card>
          <p className="text-xs font-medium text-neutral-500">
            <TermHint term="kasBebas">Kas Bebas Operasional</TermHint>
          </p>
          <p className={`mt-1 text-2xl font-semibold ${cash.cash < 0 ? "text-red-600" : "text-blue-700"}`}>
            {formatIDR(cash.cash)}
          </p>
          <p className="mt-1 text-[11px] text-neutral-400">
            Pemasukan offtaker {formatIDR(cash.inflow)} âˆ’ pengeluaran {formatIDR(cash.expenseOut)} âˆ’ pencairan {formatIDR(cash.withdrawOut)}
          </p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-neutral-500">
            <TermHint term="danaTitipan">Dana Titipan Nasabah (Liabilitas)</TermHint>
          </p>
          <p className="mt-1 text-2xl font-semibold">{formatIDR(cash.liabilities)}</p>
          <p className="mt-1 text-[11px] text-neutral-400">Total saldo tabungan belum ditarik</p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-neutral-500">Rasio Kas / Liabilitas</p>
          <p className="mt-1 text-2xl font-semibold">
            {cash.ratio === null ? "â€”" : `${(cash.ratio * 100).toFixed(0)}%`}
          </p>
          {cash.warning ? (
            <p className="mt-1 text-[11px] font-medium text-amber-700">
              âš  Kas lebih kecil dari kewajiban saldo â€” jangan pakai dana titipan untuk belanja operasional.
            </p>
          ) : (
            <p className="mt-1 text-[11px] text-neutral-400">Aman: kas â‰¥ dana titipan</p>
          )}
        </Card>
      </section>

      {/* Filter periode */}
      <form className="flex flex-wrap items-end gap-2">
        <label className="text-xs text-neutral-500">
          Dari <input type="date" name="from" defaultValue={sp.from ?? ""} className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm" />
        </label>
        <label className="text-xs text-neutral-500">
          s/d <input type="date" name="to" defaultValue={sp.to ?? ""} className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm" />
        </label>
        <SecondaryButton type="submit">Terapkan</SecondaryButton>
        <span className="text-xs text-neutral-400">Periode: {periodLabel}</span>
      </form>

      {/* FR-H2: Laba/Rugi */}
      <section className="grid gap-3 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 text-sm font-semibold">Laba / Rugi ({periodLabel})</h2>
          <div className="space-y-1.5 text-sm">
            <p className="flex justify-between"><span>Pendapatan Offtaker</span><strong className="text-blue-700">{formatIDR(pnl.revenue)}</strong></p>
            <p className="flex justify-between"><span>(âˆ’) Bahan Baku (pembelian setoran)</span><span>âˆ’{formatIDR(pnl.rawCost)}</span></p>
            <p className="flex justify-between"><span>(âˆ’) Consumables & Energi</span><span>âˆ’{formatIDR(pnl.expenses.consumable + pnl.expenses.energy)}</span></p>
            <p className="flex justify-between"><span>(âˆ’) Tenaga Kerja</span><span>âˆ’{formatIDR(pnl.expenses.labor)}</span></p>
            <p className="flex justify-between"><span>(âˆ’) Ekspedisi</span><span>âˆ’{formatIDR(pnl.expenses.freight)}</span></p>
            <p className="flex justify-between"><span>(âˆ’) Sparepart & Lain-lain</span><span>âˆ’{formatIDR(pnl.expenses.sparepart + pnl.expenses.other)}</span></p>
            <p className="flex justify-between border-t border-neutral-300 pt-2 text-base">
              <span className="font-semibold">Margin Bersih</span>
              <strong className={pnl.margin >= 0 ? "text-blue-700" : "text-red-600"}>{formatIDR(pnl.margin)}</strong>
            </p>
            <p className="flex justify-between text-xs text-neutral-500">
              <span>Margin per kg (dari {formatKg(pnl.sentWeightKg)} terkirim)</span>
              <span>{pnl.marginPerKg === null ? "â€”" : formatIDR(pnl.marginPerKg)}/kg</span>
            </p>
            <p className="text-[11px] text-neutral-400">
              Tolok ukur bisnis: margin minimal Â± Rp1.000/kg pada kapasitas 2 ton/minggu.
            </p>
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 text-sm font-semibold">Produksi & Setoran ({periodLabel})</h2>
          <div className="space-y-1.5 text-sm">
            <p className="flex justify-between"><span>Berat terkumpul (setoran)</span><strong>{formatKg(pnl.collectedWeightKg)}</strong></p>
            <p className="flex justify-between"><span>Jumlah struk setoran</span><strong>{pnl.depositCount}</strong></p>
            <p className="flex justify-between"><span>Batch selesai</span><strong>{pnl.production.batchCount}</strong></p>
            <p className="flex justify-between"><span>Output cacahan</span><strong>{formatKg(pnl.production.outputKg)}</strong></p>
            <p className="flex justify-between">
              <span>Rendemen rata-rata</span>
              <strong>{pnl.production.avgYieldPct === null ? "â€”" : `${pnl.production.avgYieldPct.toFixed(2)}%`}</strong>
            </p>
          </div>
        </Card>
      </section>

      {/* Breakdown per jenis & warna */}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Per Jenis & Warna ({periodLabel})</h2>
          <Link href="/admin/keuangan/pengeluaran"><SecondaryButton>ðŸ’¸ Pengeluaran</SecondaryButton></Link>
        </div>
        <Table>
          <thead>
            <tr>
              <Th>Kategori</Th><Th>Penjualan (kg)</Th><Th>Pendapatan</Th>
              <Th>Bahan Baku (kg)</Th><Th>Biaya Bahan</Th><Th>Margin</Th><Th>Margin/kg</Th>
            </tr>
          </thead>
          <tbody>
            {pnl.breakdown.map((b) => (
              <tr key={b.categoryId}>
                <Td className="font-medium">{b.name}</Td>
                <Td>{formatKg(b.revenueKg)}</Td>
                <Td>{formatIDR(b.revenue)}</Td>
                <Td>{formatKg(b.rawCostKg)}</Td>
                <Td>{formatIDR(b.rawCost)}</Td>
                <Td className={b.margin >= 0 ? "text-blue-700" : "text-red-600"}>{formatIDR(b.margin)}</Td>
                <Td>{b.marginPerKg === null ? "â€”" : formatIDR(b.marginPerKg)}</Td>
              </tr>
            ))}
            {pnl.breakdown.length === 0 ? <EmptyRow colSpan={7} text="Tidak ada data periode ini." /> : null}
          </tbody>
        </Table>
        <p className="mt-1 text-[11px] text-neutral-400">
          Catatan penyederhanaan: bahan baku = biaya setoran periode berjalan; belanja consumables/energi/tenaga kerja/ekspedisi
          dibebankan langsung di L/R (tidak dialokasikan per kategori).
        </p>
      </section>
    </div>
  );
}

