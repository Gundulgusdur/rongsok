import type { ReactNode } from "react";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { getPnl, getCashPosition, getCollectionSeries } from "@/lib/services/finance";
import { getWarehouseOverview } from "@/lib/services/inventory";
import { formatKg, formatIDR, dateKeyWIB } from "@/lib/format";
import { Card, Badge } from "@/components/ui";
import { DailyWeightChart } from "@/components/charts/daily-weight-chart";
import { ScrambleText } from "@/components/motion/ScrambleText";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { TermHint } from "@/components/TermHint";
import Link from "next/link";

export const metadata = { title: "Dashboard" };

const TARGET_KG_PER_WEEK = 2000; // tolok ukur bisnis: 2 ton/minggu (pemula)

function StatCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: ReactNode;
  value: string;
  hint?: string;
  tone?: "default" | "warn" | "good";
}) {
  return (
    <div
      className={`rounded-[14px] border-2 border-ink p-4 shadow-md ${
        tone === "warn" ? "bg-amber-100" : tone === "good" ? "bg-blue-100" : "bg-surface"
      }`}
    >
      <p className="text-xs font-bold text-ink">{label}</p>
      <p className={`font-display mt-1 text-2xl font-extrabold ${tone === "warn" ? "text-amber-800" : "text-ink"}`}>
        {value}
      </p>
      {hint ? <p className="mt-1 text-[11px] text-neutral-400">{hint}</p> : null}
    </div>
  );
}

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const user = await requireAdmin("dashboard");
  const sp = await searchParams;
  const period = sp.period === "week" ? "week" : "month";

  const now = new Date();
  let from: Date;
  if (period === "week") {
    from = new Date(now);
    from.setDate(from.getDate() - 6);
    from.setHours(0, 0, 0, 0);
  } else {
    from = new Date(now.getFullYear(), now.getMonth(), 1);
  }
  const to = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  // Senin minggu ini (untuk target vs realisasi produksi)
  const monday = new Date(now);
  const dow = (monday.getDay() + 6) % 7;
  monday.setDate(monday.getDate() - dow);
  monday.setHours(0, 0, 0, 0);

  // Chart: 30 hari terakhir
  const chartFrom = new Date(now);
  chartFrom.setDate(chartFrom.getDate() - 29);
  chartFrom.setHours(0, 0, 0, 0);

  const [pnl, series, cash, overview, weekBatches] = await Promise.all([
    getPnl({ from, to }),
    getCollectionSeries(chartFrom, to),
    getCashPosition(),
    getWarehouseOverview(),
    db.orm.public.ProductionBatch
      .where((b) => and(b.endedAt.isNotNull(), b.startedAt.gte(monday)))
      .all(),
  ]);

  const weekOutputKg = weekBatches.reduce((s, b) => s + Number(b.outputWeightKg), 0);
  const targetPct = Math.min(100, Math.round((weekOutputKg / TARGET_KG_PER_WEEK) * 100));
  const fgStock = overview.perWarehouse.find((w) => w.code === "WH-FG");

  const periodLabel = period === "week" ? "7 hari terakhir" : "bulan ini";
  const chartData = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(chartFrom);
    d.setDate(d.getDate() + i);
    const key = dateKeyWIB(d);
    return { day: key, kg: series.dayMap.find((x) => x.day === key)?.kg ?? 0 };
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-extrabold tracking-tight">
            <ScrambleText text="Dashboard Admin" />
          </h1>
          <p className="mt-0.5 text-sm text-neutral-500">
            Halo, {user.name} â€” ringkasan {periodLabel}.
          </p>
        </div>
        <div className="flex gap-1.5">
          <Link
            href="/admin?period=week"
            className={`rounded-xl border-2 px-3 py-1.5 text-xs font-bold transition ${period === "week" ? "border-ink bg-blue-200 text-ink shadow-sm" : "border-ink bg-surface text-ink"}`}
          >
            7 Hari
          </Link>
          <Link
            href="/admin?period=month"
            className={`rounded-xl border-2 px-3 py-1.5 text-xs font-bold transition ${period === "month" ? "border-ink bg-blue-200 text-ink shadow-sm" : "border-ink bg-surface text-ink"}`}
          >
            Bulan Ini
          </Link>
        </div>
      </div>

      {/* FR-H3: kartu ringkasan */}
      <RevealGroup className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <RevealItem>
          <StatCard
            label={`Berat Terkumpul (${periodLabel})`}
            value={formatKg(pnl.collectedWeightKg)}
            hint={`${pnl.depositCount} struk setoran`}
          />
        </RevealItem>
        <RevealItem>
          <StatCard
            label={<TermHint term="rendemen">Produksi & Rendemen</TermHint>}
            value={pnl.production.outputKg > 0 ? formatKg(pnl.production.outputKg) : "0 kg"}
            hint={`${pnl.production.batchCount} batch selesai${pnl.production.avgYieldPct !== null ? ` Â· rendemen ${pnl.production.avgYieldPct.toFixed(1)}%` : ""}`}
          />
        </RevealItem>
        <RevealItem>
          <StatCard
            label={<TermHint term="whCodes">Stok Siap Kirim (WH-FG)</TermHint>}
            value={formatKg(fgStock?.totalKg ?? 0)}
            hint="Cacahan (flakes) per jenis & warna"
          />
        </RevealItem>
        <RevealItem>
          <StatCard
            label={<TermHint term="kasBebas">Kas Bebas Operasional</TermHint>}
            value={formatIDR(cash.cash)}
            tone={cash.warning ? "warn" : "default"}
            hint={cash.warning ? "âš  Di bawah dana titipan nasabah!" : `Dana titipan: ${formatIDR(cash.liabilities)}`}
          />
        </RevealItem>
        <RevealItem>
          <StatCard
            label={<TermHint term="margin">Margin / kg</TermHint>}
            value={pnl.marginPerKg === null ? "â€”" : formatIDR(pnl.marginPerKg)}
            tone={pnl.marginPerKg !== null && pnl.marginPerKg >= 1000 ? "good" : "default"}
            hint={pnl.marginPerKg !== null && pnl.marginPerKg >= 1000 ? "â‰¥ tolok ukur Rp1.000/kg âœ“" : "Tolok ukur: min Â± Rp1.000/kg"}
          />
        </RevealItem>
        <RevealItem>
          <div className="nb-card p-4">
          <p className="text-xs font-medium text-neutral-500">Target vs Realisasi Produksi (minggu ini)</p>
          <p className="mt-1 text-2xl font-semibold">
            {formatKg(weekOutputKg)} <span className="text-sm font-normal text-neutral-400">/ {formatKg(TARGET_KG_PER_WEEK)}</span>
          </p>
          <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-neutral-100">
            <div
              className={`h-full rounded-full ${targetPct >= 100 ? "bg-green-500" : targetPct >= 50 ? "bg-amber-400" : "bg-neutral-300"}`}
              style={{ width: `${targetPct}%` }}
            />
          </div>
          <p className="mt-1 text-[11px] text-neutral-400">{targetPct}% dari target 2 ton/minggu</p>
          </div>
        </RevealItem>
      </RevealGroup>

      {/* Chart tren setoran 30 hari */}
      <Reveal>
        <Card>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Tren Setoran 30 Hari (kg/hari)</h2>
            <Badge tone="neutral">semua jenis</Badge>
          </div>
          <DailyWeightChart data={chartData} />
        </Card>
      </Reveal>

      {/* Top jenis & warna */}
      <Card>
        <h2 className="mb-2 text-sm font-semibold">Top Jenis & Warna (30 hari)</h2>
        {series.topCategories.length === 0 ? (
          <p className="text-sm text-neutral-400">Belum ada setoran 30 hari terakhir.</p>
        ) : (
          <ul className="divide-y divide-neutral-100 text-sm">
            {series.topCategories.map((t, i) => (
              <li key={t.categoryId} className="flex items-center justify-between gap-2 py-1.5">
                <span>
                  <span className="mr-2 font-mono text-xs text-neutral-400">#{i + 1}</span>
                  {t.name}
                </span>
                <span className="text-neutral-500">
                  {formatKg(t.kg)} Â· {formatIDR(t.value)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <p className="text-[11px] text-neutral-400">
        Navigasi cepat:{" "}
        <Link href="/admin/setoran" className="underline">setoran</Link> Â·{" "}
        <Link href="/admin/produksi" className="underline">produksi</Link> Â·{" "}
        <Link href="/admin/gudang" className="underline">gudang</Link> Â·{" "}
        <Link href="/admin/penjualan" className="underline">penjualan</Link> Â·{" "}
        <Link href="/admin/keuangan" className="underline">keuangan</Link> Â·{" "}
        <Link href="/admin/penjemputan" className="underline">penjemputan</Link>
      </p>
    </div>
  );
}

