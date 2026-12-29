import { requireAdmin } from "@/lib/dal";
import { getPnl } from "@/lib/services/finance";
import { formatIDR, formatKg } from "@/lib/format";
import { PageHeader, Card, Table, Th, Td, EmptyRow } from "@/components/ui";

export const metadata = { title: "Laporan" };

function monthRange(): { from: Date; to: Date } {
  const now = new Date();
  return {
    from: new Date(now.getFullYear(), now.getMonth(), 1),
    to: new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999),
  };
}

const btn =
  "rounded-xl border-2 border-ink bg-blue-200 px-4 py-2 text-sm font-bold text-ink shadow-sm transition hover:-translate-y-0.5 hover:shadow-md";

export default async function LaporanPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  await requireAdmin("laporan");
  const sp = await searchParams;
  const def = monthRange();
  const from = sp.from ? new Date(`${sp.from}T00:00:00`) : def.from;
  const to = sp.to ? new Date(`${sp.to}T23:59:59.999`) : def.to;

  const pnl = await getPnl({ from, to });
  const q = `from=${sp.from ?? def.from.toISOString().slice(0, 10)}&to=${sp.to ?? def.to.toISOString().slice(0, 10)}`;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Laporan & Ekspor"
        description="Ringkasan Laba/Rugi periode + unduh .xlsx (setoran, saldo, inventori, L/R) dan .pdf."
      />

      <form className="flex flex-wrap items-end gap-2">
        <label className="text-xs text-neutral-500">
          Dari{" "}
          <input type="date" name="from" defaultValue={sp.from ?? ""} className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm" />
        </label>
        <label className="text-xs text-neutral-500">
          s/d{" "}
          <input type="date" name="to" defaultValue={sp.to ?? ""} className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm" />
        </label>
        <button type="submit" className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs font-medium text-neutral-600 hover:bg-neutral-50">
          Terapkan
        </button>
      </form>

      <div className="flex flex-wrap gap-2">
        <a href={`/api/laporan/xlsx?${q}`} className={btn}>â¬‡ Unduh Excel (.xlsx)</a>
        <a href={`/api/laporan/pdf?${q}`} className={btn}>â¬‡ Unduh PDF</a>
      </div>

      <Card>
        <h2 className="mb-3 text-sm font-semibold">Ringkasan Laba/Rugi</h2>
        <div className="space-y-1.5 text-sm">
          <p className="flex justify-between"><span>Pendapatan Offtaker</span><strong>{formatIDR(pnl.revenue)}</strong></p>
          <p className="flex justify-between"><span>Bahan Baku</span><span>âˆ’{formatIDR(pnl.rawCost)}</span></p>
          <p className="flex justify-between"><span>Consumables & Energi</span><span>âˆ’{formatIDR(pnl.expenses.consumable + pnl.expenses.energy)}</span></p>
          <p className="flex justify-between"><span>Tenaga Kerja</span><span>âˆ’{formatIDR(pnl.expenses.labor)}</span></p>
          <p className="flex justify-between"><span>Ekspedisi</span><span>âˆ’{formatIDR(pnl.expenses.freight)}</span></p>
          <p className="flex justify-between"><span>Sparepart & Lain-lain</span><span>âˆ’{formatIDR(pnl.expenses.sparepart + pnl.expenses.other)}</span></p>
          <p className="flex justify-between border-t border-neutral-300 pt-2 font-semibold">
            <span>Margin Bersih</span>
            <span className={pnl.margin >= 0 ? "text-blue-700" : "text-red-600"}>{formatIDR(pnl.margin)}</span>
          </p>
          <p className="text-xs text-neutral-500">
            Margin/kg: {pnl.marginPerKg === null ? "â€”" : formatIDR(pnl.marginPerKg)} Â· Berat terkumpul: {formatKg(pnl.collectedWeightKg)} Â· Produksi: {formatKg(pnl.production.outputKg)}
          </p>
        </div>
      </Card>

      <section>
        <h2 className="mb-2 text-sm font-semibold">Per Jenis & Warna</h2>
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
                <Td>{b.revenueKg.toFixed(2)}</Td>
                <Td>{formatIDR(b.revenue)}</Td>
                <Td>{b.rawCostKg.toFixed(2)}</Td>
                <Td>{formatIDR(b.rawCost)}</Td>
                <Td className={b.margin >= 0 ? "text-blue-700" : "text-red-600"}>{formatIDR(b.margin)}</Td>
                <Td>{b.marginPerKg === null ? "â€”" : formatIDR(b.marginPerKg)}</Td>
              </tr>
            ))}
            {pnl.breakdown.length === 0 ? <EmptyRow colSpan={7} text="Tidak ada data periode ini." /> : null}
          </tbody>
        </Table>
      </section>
    </div>
  );
}

