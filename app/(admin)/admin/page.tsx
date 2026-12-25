import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { formatKg, formatNumber } from "@/lib/format";

type Stats = {
  nasabahAktif: number;
  totalSetoran: number;
  totalBeratKg: number;
};

async function getStats(): Promise<Stats | null> {
  try {
    const [nasabah, setoran, berat] = await Promise.all([
      db.orm.public.User
        .where((u) =>
          and(u.role.eq("NASABAH"), u.status.eq("ACTIVE"), u.deletedAt.isNull()),
        )
        .aggregate((a) => ({ n: a.count() })),
      db.orm.public.DepositTransaction
        .where((t) => t.deletedAt.isNull())
        .aggregate((a) => ({ n: a.count() })),
      db.orm.public.DepositTransaction
        .where((t) => t.deletedAt.isNull())
        .aggregate((a) => ({ total: a.sum("totalWeightKg") })),
    ]);
    return {
      nasabahAktif: nasabah.n,
      totalSetoran: setoran.n,
      totalBeratKg: Number(berat.total ?? 0),
    };
  } catch {
    return null; // DB belum di-init / belum jalan
  }
}

function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-4">
      <p className="text-xs font-medium text-neutral-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-neutral-900">{value}</p>
      {hint ? <p className="mt-1 text-[11px] text-neutral-400">{hint}</p> : null}
    </div>
  );
}

export default async function AdminDashboardPage() {
  const user = await requireAdmin();
  const stats = await getStats();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold">Dashboard Admin</h1>
        <p className="mt-0.5 text-sm text-neutral-500">
          Halo, {user.name} — ringkasan operasional bank sampah.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          label="Nasabah Aktif"
          value={stats ? formatNumber(stats.nasabahAktif) : "—"}
          hint="Penabung sampah terdaftar"
        />
        <StatCard
          label="Total Struk Setoran"
          value={stats ? formatNumber(stats.totalSetoran) : "—"}
          hint="Transaksi setor tervalidasi"
        />
        <StatCard
          label="Total Berat Terkumpul"
          value={stats ? formatKg(stats.totalBeratKg) : "—"}
          hint="Semua jenis & warna plastik"
        />
      </div>

      {stats === null ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Database belum siap. Jalankan{" "}
          <code className="rounded bg-white px-1.5 py-0.5 text-xs">npm run db:init</code>{" "}
          lalu{" "}
          <code className="rounded bg-white px-1.5 py-0.5 text-xs">npm run db:seed</code>{" "}
          setelah PostgreSQL tersedia (lihat README).
        </div>
      ) : (
        <div className="rounded-2xl border border-neutral-200 bg-white p-4">
          <h2 className="text-sm font-semibold">Modul tersedia</h2>
          <p className="mt-1 text-xs text-neutral-500">
            Fase 0 (fondasi) selesai: auth Admin/Nasabah, RBAC via proxy, audit-log helper,
            generator nomor transaksi, dan seed master data. Modul Setoran, Master Data,
            Penarikan, Produksi, Gudang, Penjualan, Keuangan, Laporan, dan Mesin dibangun
            pada Fase 1–3 sesuai roadmap.
          </p>
        </div>
      )}
    </div>
  );
}