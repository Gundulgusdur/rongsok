import { requireAdmin } from "@/lib/dal";
import { getAnalytics } from "@/lib/services/analytics";
import { formatKg } from "@/lib/format";
import { PageHeader, Card, Table, Th, Td, EmptyRow, Badge } from "@/components/ui";
import { CountUp } from "@/components/motion/CountUp";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { TermHint } from "@/components/TermHint";
import {
  TrendLineChart,
  MixStackChart,
  MarginLineChart,
} from "@/components/charts/analytics-charts";

export const metadata = { title: "Analitik" };

const DAY_NAMES = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

export default async function AnalitikPage() {
  await requireAdmin("analitik");
  const a = await getAnalytics();

  const maxHeatKg = Math.max(1, ...a.heat.map((h) => h.kg));
  const heatCell = (day: number, hour: number) => {
    const c = a.heat.find((h) => h.day === day && h.hour === hour);
    if (!c) return { bg: "bg-neutral-100", title: `${DAY_NAMES[day]} ${hour}:00 â€” 0` };
    const intensity = Math.min(1, c.kg / maxHeatKg);
    return {
      bg: intensity > 0.66 ? "bg-blue-600" : intensity > 0.33 ? "bg-emerald-400" : "bg-emerald-200",
      title: `${DAY_NAMES[day]} ${hour}:00 â€” ${c.n} struk Â· ${formatKg(c.kg)}`,
    };
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Analitik"
        description={
          <>
          Kebiasaan dari <TermHint term="channel">waktu, barang, dan transaksi nasabah</TermHint> â€”
          plus sinyal untuk keputusan ekspansi.
        </>
        }
      />

      {/* KPI */}
      <RevealGroup className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <RevealItem>
          <div className="nb-card p-4">
            <span className="mb-2 block h-1.5 w-10 rounded-full bg-emerald-400" />
            <p className="text-xs font-bold text-ink">Total Plastik</p>
            <p className="font-display mt-1 text-2xl font-extrabold text-blue-700">
              <CountUp value={a.kpi.totalKg} kind="kg" />
            </p>
          </div>
        </RevealItem>
        <RevealItem>
          <div className="nb-card p-4">
            <span className="mb-2 block h-1.5 w-10 rounded-full bg-blue-300" />
            <p className="text-xs font-bold text-ink">Struk Setoran</p>
            <p className="font-display mt-1 text-2xl font-extrabold">
              <CountUp value={a.kpi.totalStruk} kind="int" />
            </p>
          </div>
        </RevealItem>
        <RevealItem>
          <div className="nb-card p-4">
            <span className="mb-2 block h-1.5 w-10 rounded-full bg-orange-400" />
            <p className="text-xs font-bold text-ink">Nasabah Aktif (30 hari)</p>
            <p className="font-display mt-1 text-2xl font-extrabold">
              <CountUp value={a.kpi.activeNasabah} kind="int" />
              <span className="text-sm font-semibold text-neutral-400"> / {a.kpi.totalNasabah}</span>
            </p>
          </div>
        </RevealItem>
        <RevealItem>
          <div className="nb-card p-4">
            <span className="mb-2 block h-1.5 w-10 rounded-full bg-red-300" />
            <p className="text-xs font-bold text-ink">Kecamatan Terpadat</p>
            <p className="font-display mt-1 truncate text-2xl font-extrabold">
              {a.kecamatan[0]?.name ?? "â€”"}
            </p>
          </div>
        </RevealItem>
      </RevealGroup>

      {/* Heatmap kebiasaan waktu */}
      <Reveal>
        <Card>
          <h2 className="mb-1 text-sm font-bold">Kebiasaan Waktu â€” heatmap hari Ã— jam</h2>
          <p className="mb-3 text-xs text-neutral-500">
            Intensitas = berat setoran. Titik gelap = jam ramai.
          </p>
          <div className="overflow-x-auto" data-lenis-prevent>
            <div className="min-w-[720px]">
              {DAY_NAMES.map((dn, day) => (
                <div key={dn} className="mb-0.5 flex items-center gap-0.5">
                  <span className="w-8 shrink-0 text-[10px] font-semibold text-neutral-400">{dn}</span>
                  {Array.from({ length: 24 }, (_, hour) => {
                    const c = heatCell(day, hour);
                    return (
                      <span
                        key={hour}
                        title={c.title}
                        className={`h-4 flex-1 rounded-sm ${c.bg}`}
                      />
                    );
                  })}
                </div>
              ))}
              <div className="mt-1 flex items-center gap-0.5 pl-8">
                {Array.from({ length: 24 }, (_, hour) => (
                  <span key={hour} className="flex-1 text-center text-[8px] text-neutral-400">
                    {hour % 4 === 0 ? hour : ""}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </Card>
      </Reveal>

      {/* Tren & mix */}
      <RevealGroup className="grid gap-3 lg:grid-cols-2">
        <RevealItem>
          <Card>
            <h2 className="mb-2 text-sm font-bold">Tren 12 Bulan</h2>
            <TrendLineChart data={a.trend} />
          </Card>
        </RevealItem>
        <RevealItem>
          <Card>
            <h2 className="mb-2 text-sm font-bold">
              <TermHint term="noMix">Mix Kategori</TermHint> per Bulan (kg)
            </h2>
            <MixStackChart data={a.mix} />
          </Card>
        </RevealItem>
      </RevealGroup>

      {/* Kebiasaan nasabah */}
      <RevealGroup className="grid gap-3 lg:grid-cols-3">
        <RevealItem>
          <Card>
            <h2 className="mb-2 text-sm font-bold">Distribusi Frekuensi Setoran</h2>
            <div className="space-y-1.5">
              {a.freqDist.map((f) => {
                const max = Math.max(1, ...a.freqDist.map((x) => x.n));
                return (
                  <div key={f.label} className="flex items-center gap-2">
                    <span className="w-12 text-xs text-neutral-500">{f.label}</span>
                    <div className="h-3 flex-1 overflow-hidden rounded-full bg-neutral-100">
                      <div
                        className="h-full rounded-full bg-blue-500"
                        style={{ width: `${(f.n / max) * 100}%` }}
                      />
                    </div>
                    <span className="w-8 text-right text-xs font-semibold">{f.n}</span>
                  </div>
                );
              })}
            </div>
          </Card>
        </RevealItem>
        <RevealItem>
          <Card>
            <h2 className="mb-2 text-sm font-bold">Top Penabung</h2>
            <Table>
              <thead>
                <tr>
                  <Th>Nama</Th>
                  <Th>Kg</Th>
                  <Th>Struk</Th>
                </tr>
              </thead>
              <tbody>
                {a.topSavers.map((s) => (
                  <tr key={s.name}>
                    <Td className="font-medium">{s.name}</Td>
                    <Td>{formatKg(s.kg)}</Td>
                    <Td>{s.n}</Td>
                  </tr>
                ))}
                {a.topSavers.length === 0 ? <EmptyRow colSpan={3} text="Belum ada data." /> : null}
              </tbody>
            </Table>
          </Card>
        </RevealItem>
        <RevealItem>
          <Card>
            <h2 className="mb-2 text-sm font-bold">Kohort Nasabah Baru (per bulan)</h2>
            <div className="space-y-1">
              {a.cohort.map((c) => (
                <div key={c.month} className="flex items-center justify-between text-xs">
                  <span className="text-neutral-500">{c.month}</span>
                  <Badge tone="neutral">+{c.n}</Badge>
                </div>
              ))}
              {a.cohort.length === 0 ? (
                <p className="text-xs text-neutral-400">Belum ada kohort.</p>
              ) : null}
            </div>
          </Card>
        </RevealItem>
      </RevealGroup>

      {/* Ekspansi */}
      <Reveal>
        <Card>
          <h2 className="mb-1 text-sm font-bold">
            <TermHint term="kecamatan">Ekspansi â€” Sebaran Kecamatan</TermHint>
          </h2>
          <Table>
            <thead>
              <tr>
                <Th>Kecamatan</Th>
                <Th>Nasabah</Th>
                <Th>Total Kg</Th>
              </tr>
            </thead>
            <tbody>
              {a.kecamatan.map((k) => (
                <tr key={k.name}>
                  <Td className="font-medium">{k.name}</Td>
                  <Td>{k.users}</Td>
                  <Td>{formatKg(k.kg)}</Td>
                </tr>
              ))}
              {a.kecamatan.length === 0 ? <EmptyRow colSpan={3} text="Belum ada data kecamatan." /> : null}
            </tbody>
          </Table>
        </Card>
      </Reveal>

      <RevealGroup className="grid gap-3 lg:grid-cols-2">
        <RevealItem>
          <Card>
            <h2 className="mb-2 text-sm font-bold">
              <TermHint term="rendemen">Utilisasi Mesin</TermHint> (30 hari)
            </h2>
            <Table>
              <thead>
                <tr>
                  <Th>Mesin</Th>
                  <Th>Jam Pakai</Th>
                  <Th>Utilisasi</Th>
                </tr>
              </thead>
              <tbody>
                {a.machines.map((m) => (
                  <tr key={m.name}>
                    <Td className="font-medium">{m.name}</Td>
                    <Td>{m.hours30d.toFixed(1)} jam</Td>
                    <Td>
                      <Badge tone={m.utilPct >= 70 ? "green" : m.utilPct >= 40 ? "amber" : "red"}>
                        {m.utilPct}%
                      </Badge>
                    </Td>
                  </tr>
                ))}
                {a.machines.length === 0 ? <EmptyRow colSpan={3} text="Belum ada mesin." /> : null}
              </tbody>
            </Table>
          </Card>
        </RevealItem>
        <RevealItem>
          <Card>
            <h2 className="mb-2 text-sm font-bold">
              <TermHint term="margin">Margin per kg</TermHint> (tren)
            </h2>
            <MarginLineChart data={a.margin} />
          </Card>
        </RevealItem>
      </RevealGroup>

      <Reveal>
        <Card>
          <h2 className="mb-2 text-sm font-bold">
            <TermHint term="offtaker">Ketergantungan Offtaker</TermHint>
          </h2>
          <div className="space-y-1.5">
            {a.offtakers.map((o) => (
              <div key={o.name} className="flex items-center gap-2">
                <span className="w-40 truncate text-xs font-medium">{o.name}</span>
                <div className="h-3 flex-1 overflow-hidden rounded-full bg-neutral-100">
                  <div className="h-full rounded-full bg-blue-500" style={{ width: `${o.sharePct}%` }} />
                </div>
                <span className="w-20 text-right text-xs text-neutral-500">
                  {o.sharePct}% Â· {formatKg(o.kg)}
                </span>
              </div>
            ))}
            {a.offtakers.length === 0 ? (
              <p className="text-xs text-neutral-400">Belum ada pengiriman.</p>
            ) : null}
          </div>
        </Card>
      </Reveal>

      <p className="text-[11px] text-neutral-400">
        Semua angka diturunkan dari jurnal &amp; movement yang append-only â€” tidak ada angka yang
        diedit manual.
      </p>
    </div>
  );
}

