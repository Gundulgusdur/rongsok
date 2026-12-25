import { requireNasabah } from "@/lib/dal";
import { db } from "@/prisma/db";
import { formatIDR, formatKg, formatNumber, formatDateTimeWIB } from "@/lib/format";
import Link from "next/link";

export default async function PortalHomePage() {
  const { user, profile } = await requireNasabah();

  let summary: { saldo: number; totalKg: number; totalTransaksi: number } | null = null;
  if (profile) {
    try {
      const trx = await db.orm.public.DepositTransaction
        .where({ nasabahId: user.id })
        .select("id")
        .all();
      const ids = trx.map((t) => t.id);
      let totalKg = 0;
      if (ids.length > 0) {
        const agg = await db.orm.public.DepositItem
          .where((i) => i.transactionId.in(ids))
          .aggregate((a) => ({ total: a.sum("weightKg") }));
        totalKg = Number(agg.total ?? 0);
      }
      summary = {
        saldo: Number(profile.balance),
        totalKg,
        totalTransaksi: trx.length,
      };
    } catch {
      summary = { saldo: Number(profile.balance), totalKg: 0, totalTransaksi: 0 };
    }
  }

  let notifications: Array<{ id: string; title: string; body: string | null; createdAt: Date }> = [];
  if (profile) {
    try {
      notifications = await db.orm.public.Notification
        .where({ userId: user.id })
        .orderBy((n) => n.createdAt.desc())
        .limit(5)
        .all();
    } catch {
      notifications = [];
    }
  }

  return (
    <div className="space-y-4">
      {!profile ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          Profil penabung kamu belum dibuat oleh Admin. Hubungi petugas bank sampah untuk
          pendaftaran (nomor rekening tabungan).
        </div>
      ) : (
        <div className="rounded-2xl bg-emerald-600 p-5 text-white">
          <p className="text-xs font-medium text-emerald-100">Saldo Tabungan</p>
          <p className="mt-1 text-3xl font-bold">{formatIDR(summary?.saldo ?? 0)}</p>
          <p className="mt-1 text-[11px] text-emerald-100">
            {profile.accountNo} · a.n. {user.name}
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-neutral-200 bg-white p-4">
          <p className="text-xs font-medium text-neutral-500">Total Sampah Disetor</p>
          <p className="mt-1 text-xl font-semibold">{formatKg(summary?.totalKg ?? 0)}</p>
        </div>
        <div className="rounded-2xl border border-neutral-200 bg-white p-4">
          <p className="text-xs font-medium text-neutral-500">Jumlah Transaksi</p>
          <p className="mt-1 text-xl font-semibold">{formatNumber(summary?.totalTransaksi ?? 0)}</p>
        </div>
      </div>

      {notifications.length > 0 ? (
        <section>
          <h2 className="mb-2 text-sm font-semibold">Notifikasi Terbaru</h2>
          <div className="space-y-2">
            {notifications.map((n) => (
              <div key={n.id} className="rounded-2xl border border-neutral-200 bg-white p-3">
                <p className="text-sm font-medium">{n.title}</p>
                {n.body ? <p className="mt-0.5 text-xs text-neutral-500">{n.body}</p> : null}
                <p className="mt-1 text-[10px] text-neutral-400">{formatDateTimeWIB(n.createdAt)}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <div className="grid grid-cols-2 gap-3">
        <Link
          href="/portal/harga"
          className="rounded-2xl border border-neutral-200 bg-white p-4 text-sm font-medium hover:border-emerald-300"
        >
          🏷️ Harga Hari Ini
          <span className="mt-1 block text-[11px] font-normal text-neutral-400">
            Katalog harga beli & panduan memilah
          </span>
        </Link>
        <Link
          href="/portal/tarik"
          className="rounded-2xl border border-neutral-200 bg-white p-4 text-sm font-medium hover:border-emerald-300"
        >
          💸 Tarik Saldo
          <span className="mt-1 block text-[11px] font-normal text-neutral-400">
            Ajukan pencairan tunai / transfer
          </span>
        </Link>
        <Link
          href="/portal/jemput"
          className="col-span-2 rounded-2xl border border-neutral-200 bg-white p-4 text-sm font-medium hover:border-emerald-300"
        >
          🛵 Penjemputan
          <span className="mt-1 block text-[11px] font-normal text-neutral-400">
            Sampah menumpuk? Minta admin menjemput ke rumahmu
          </span>
        </Link>
      </div>
    </div>
  );
}