import { requireNasabah } from "@/lib/dal";
import { db } from "@/prisma/db";
import { or } from "@prisma/orm-postgres/orm-client";
import { formatIDR, formatKg, formatDateTimeWIB } from "@/lib/format";
import { CountUp } from "@/components/motion/CountUp";
import { Spotlight } from "@/components/motion/Spotlight";
import { RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { NavIcon } from "@/components/shell/nav-icons";
import { TermHint } from "@/components/TermHint";
import Link from "next/link";

export default async function PortalHomePage() {
  const { user, profile } = await requireNasabah("portal");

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
        .where((n) => or(n.userId.eq(user.id), n.userId.isNull()))
        .orderBy((n) => n.createdAt.desc())
        .limit(5)
        .all();
    } catch {
      notifications = [];
    }
  }

  // FR-I4: dampak lingkungan & papan peringkat
  const CO2E_PER_KG = 1.5; // referensi placeholder: kg CO2e dicegah per kg plastik didaur ulang
  let leaderboard: Array<{ rank: number; name: string; kg: number; isMe: boolean }> = [];
  let myRank: number | null = null;
  if (profile) {
    try {
      const rows = await db.orm.public.DepositTransaction
        .where((t) => t.deletedAt.isNull())
        .groupBy("nasabahId")
        .aggregate((a) => ({ kg: a.sum("totalWeightKg") }));
      const sorted = rows
        .map((r) => ({ nasabahId: r.nasabahId, kg: Number(r.kg ?? 0) }))
        .filter((r) => r.kg > 0)
        .sort((a, b) => b.kg - a.kg);
      const top = sorted.slice(0, 5);
      const topUsers = top.length
        ? await db.orm.public.User.where((u) => u.id.in(top.map((t) => t.nasabahId))).all()
        : [];
      const nameMap = new Map(topUsers.map((u) => [u.id, u.name]));
      leaderboard = top.map((r, i) => ({
        rank: i + 1,
        name: nameMap.get(r.nasabahId) ?? "â€”",
        kg: r.kg,
        isMe: r.nasabahId === user.id,
      }));
      const idx = sorted.findIndex((r) => r.nasabahId === user.id);
      myRank = idx >= 0 ? idx + 1 : null;
    } catch {
      // DB belum siap â€” abaikan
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
        <Spotlight className="rounded-[14px] border-2 border-ink bg-blue-200 p-5 text-ink shadow-md">
          <span className="inline-block rounded-lg border-2 border-ink bg-surface px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-ink">
            <TermHint term="saldo">Saldo Tabungan</TermHint>
          </span>
          <p className="font-display mt-1 text-3xl font-extrabold">{formatIDR(summary?.saldo ?? 0)}</p>
          <p className="mt-1 text-[11px] font-medium text-ink/70">
            {profile.accountNo} Â· a.n. {user.name}
          </p>
        </Spotlight>
      )}

      {/* Aksi cepat â€” taruh paling atas untuk mobile (tap target besar) */}
      <section aria-label="Aksi cepat">
        <RevealGroup className="grid grid-cols-2 gap-2.5">
          <RevealItem>
            <Link href="/portal/tarik" className="quick-action">
              <span
                className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-ink bg-emerald-200 text-ink"
                aria-hidden
              >
                <NavIcon name="tarik" className="h-5 w-5" />
              </span>
              <span className="mt-1.5 block text-sm font-semibold">Tarik Saldo</span>
              <span className="mt-0.5 block text-[11px] text-neutral-500">Tunai / transfer</span>
            </Link>
          </RevealItem>
          <RevealItem>
            <Link href="/portal/jemput" className="quick-action">
              <span
                className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-ink bg-emerald-200 text-ink"
                aria-hidden
              >
                <NavIcon name="jemput" className="h-5 w-5" />
              </span>
              <span className="mt-1.5 block text-sm font-semibold">Minta Jemput</span>
              <span className="mt-0.5 block text-[11px] text-neutral-500">Sampah di rumah</span>
            </Link>
          </RevealItem>
          <RevealItem>
            <Link href="/portal/riwayat" className="quick-action">
              <span
                className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-ink bg-emerald-200 text-ink"
                aria-hidden
              >
                <NavIcon name="riwayat" className="h-5 w-5" />
              </span>
              <span className="mt-1.5 block text-sm font-semibold">Riwayat</span>
              <span className="mt-0.5 block text-[11px] text-neutral-500">Setoran & penarikan</span>
            </Link>
          </RevealItem>
          <RevealItem>
            <Link href="/portal/harga" className="quick-action">
              <span
                className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-ink bg-emerald-200 text-ink"
                aria-hidden
              >
                <NavIcon name="harga" className="h-5 w-5" />
              </span>
              <span className="mt-1.5 block text-sm font-semibold">Harga Hari Ini</span>
              <span className="mt-0.5 block text-[11px] text-neutral-500">Katalog & pemilahan</span>
            </Link>
          </RevealItem>
        </RevealGroup>
      </section>

      <RevealGroup className="grid grid-cols-2 gap-3">
        <RevealItem>
          <div className="nb-card p-4">
            <p className="text-xs font-medium text-neutral-500">Total Sampah Disetor</p>
            <p className="mt-1 text-xl font-semibold">
              <CountUp value={summary?.totalKg ?? 0} kind="kg" />
            </p>
          </div>
        </RevealItem>
        <RevealItem>
          <div className="nb-card p-4">
            <p className="text-xs font-medium text-neutral-500">Jumlah Transaksi</p>
            <p className="mt-1 text-xl font-semibold">
              <CountUp value={summary?.totalTransaksi ?? 0} kind="int" />
            </p>
          </div>
        </RevealItem>
      </RevealGroup>

      {notifications.length > 0 ? (
        <section>
          <h2 className="mb-2 text-sm font-semibold">Notifikasi Terbaru</h2>
          <div className="space-y-2">
            {notifications.map((n) => (
              <div key={n.id} className="nb-card p-3">
                <p className="text-sm font-medium">{n.title}</p>
                {n.body ? <p className="mt-0.5 text-xs text-neutral-500">{n.body}</p> : null}
                <p className="mt-1 text-[10px] text-neutral-400">{formatDateTimeWIB(n.createdAt)}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {profile && summary ? (
        <section className="rounded-2xl border border-green-200 bg-green-50/60 p-4">
          <h2 className="flex items-center gap-1.5 text-sm font-semibold text-green-900">
            <NavIcon name="leaf" className="h-4 w-4 text-green-600" />{" "}
            <TermHint term="co2e">Dampak Lingkungan Kamu</TermHint>
          </h2>
          <div className="mt-2 grid grid-cols-3 gap-2 text-center">
            <div>
              <p className="text-lg font-bold text-green-800">{formatKg(summary.totalKg)}</p>
              <p className="text-[10px] text-green-600">plastik terselamatkan</p>
            </div>
            <div>
              <p className="text-lg font-bold text-green-800">{formatKg(summary.totalKg * CO2E_PER_KG)}</p>
              <p className="text-[10px] text-green-600">estimasi COâ‚‚e dicegah*</p>
            </div>
            <div>
              <p className="text-lg font-bold text-green-800">#{myRank ?? "â€”"}</p>
              <p className="text-[10px] text-green-600">peringkat penabung</p>
            </div>
          </div>
          <p className="mt-2 text-[10px] text-green-600">
            *estimasi {CO2E_PER_KG} kg COâ‚‚e per kg plastik didaur ulang (referensi)
          </p>
        </section>
      ) : null}

      {leaderboard.length > 0 ? (
        <section>
          <h2 className="mb-2 text-sm font-semibold">Papan Peringkat Penabung</h2>
          <div className="nb-card p-3">
            <ol className="space-y-1.5 text-sm">
              {leaderboard.map((l) => (
                <li
                  key={l.rank}
                  className={`flex justify-between gap-2 ${l.isMe ? "font-semibold text-blue-700" : ""}`}
                >
                  <span>
                    #{l.rank} {l.name}
                    {l.isMe ? " (kamu)" : ""}
                  </span>
                  <span className="text-neutral-500">{formatKg(l.kg)}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      ) : null}

    </div>
  );
}

