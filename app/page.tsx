import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { db } from "@/prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { ParticleText } from "@/components/landing/ParticleText";
import { CountUp } from "@/components/motion/CountUp";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/Reveal";
import { Marquee } from "@/components/landing/Marquee";
import { NavIcon } from "@/components/shell/nav-icons";
import { MENUS } from "@/lib/menu";
import { PrimaryButton, SecondaryButton } from "@/components/ui";

export const metadata = {
  title: "Bank Sampah ERP â€” Daur Ulang Plastik",
  description:
    "ERP manajemen bank sampah & pengolahan plastik: setoran, produksi, gudang, penjualan, keuangan, dan portal penabung.",
};

const FEATURES = [
  { icon: "setoran", title: "Setoran multi-item", desc: "Timbang beberapa jenis plastik sekaligus â€” saldo & jurnal wallet otomatis." },
  { icon: "produksi", title: "Produksi & rendemen", desc: "Batch cacah-cuci dengan yield, consumables, dan stok flakes per jenis." },
  { icon: "gudang", title: "Gudang multi-tahap", desc: "WH-RAW / SORT / FG / SUP, stock opname, sampai pengemasan lot karung." },
  { icon: "penjualan", title: "Penjualan offtaker", desc: "Surat jalan, rekonsiliasi timbangan, faktur, dan pembayaran." },
  { icon: "keuangan", title: "Kas & pengeluaran", desc: "Posisi kas operasional vs dana titipan nasabah, lengkap dengan pengeluaran." },
  { icon: "laporan", title: "Laporan & ekspor", desc: "Rekap berat, nilai, dan tren 30 hari â€” ekspor PDF / Excel." },
];

const STEPS = [
  { n: "01", title: "Daftarkan akun", desc: "Admin membuat akun nasabah beserta nomor rekening tabungan." },
  { n: "02", title: "Setor sampah", desc: "Nasabah menyetor plastik; petugas menimbang & mencatat per jenis." },
  { n: "03", title: "Saldo bertambah", desc: "Jurnal kredit otomatis memakai harga beli per jenis & warna." },
  { n: "04", title: "Tarik tunai", desc: "Pengajuan pencairan tunai / transfer disetujui admin." },
];

export default async function RootPage() {
  const session = await auth();
  if (session?.user) {
    redirect(session.user.area === "ADMIN" ? "/admin" : "/portal");
  }

  // Statistik publik (aman bila DB belum siap)
  let stats = { nasabah: 0, kg: 0, setoran: 0 };
  try {
    const prof = await db.orm.public.NasabahProfile.aggregate((a) => ({ n: a.count() }));
    const dep = await db.orm.public.DepositTransaction
      .where((t) => and(t.deletedAt.isNull()))
      .aggregate((a) => ({ n: a.count(), kg: a.sum("totalWeightKg") }));
    stats = { nasabah: prof.n, kg: Number(dep.kg ?? 0), setoran: dep.n };
  } catch {
    // DB belum siap â€” tampilkan nol
  }

  const marqueeLabels = MENUS.filter((m) => m.area === "ADMIN").map((m) => m.label);

  return (
    <main className="min-h-screen bg-neutral-50">
      {/* ============ HERO ============ */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(600px circle at 20% 10%, rgba(35,75,255,0.10), transparent 60%), radial-gradient(500px circle at 85% 30%, rgba(48,209,88,0.10), transparent 60%)",
          }}
        />
        <div className="relative mx-auto max-w-5xl px-4 pb-14 pt-16 sm:pt-24">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-xl border-2 border-ink bg-surface px-3 py-1.5 text-xs font-bold text-ink shadow-sm">
              <NavIcon name="recycle" className="h-3.5 w-3.5 text-blue-600" />
              PT. Majestic Buana Group â€” Daur Ulang Plastik
            </span>
          </Reveal>

          <ParticleText text="BANK SAMPAH" className="mt-6 max-w-3xl" />
          <p className="font-display mt-3 max-w-3xl text-4xl font-extrabold leading-[1.05] tracking-tight text-neutral-900 sm:text-6xl">
            Kelola semuanya,{" "}
            <span className="rounded-xl border-2 border-ink bg-blue-200 px-2 text-ink shadow-sm">
              cuan dari daur ulang.
            </span>
          </p>

          <Reveal delay={0.1}>
            <p className="mt-5 max-w-xl text-base text-neutral-600 sm:text-lg">
              Satu sistem untuk setoran nasabah, produksi cacahan, gudang multi-tahap, penjualan
              offtaker, sampai keuangan & laporan â€” plus portal penabung untuk nasabah.
            </p>
          </Reveal>

          <Reveal delay={0.18}>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/login">
                <PrimaryButton className="px-6 py-3 text-base">Masuk ke Dashboard</PrimaryButton>
              </Link>
              <Link href="#fitur">
                <SecondaryButton className="px-5 py-3 text-sm">Lihat Fitur</SecondaryButton>
              </Link>
            </div>
          </Reveal>

          {/* Statistik hidup */}
          <RevealGroup className="mt-12 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <RevealItem>
              <div className="nb-card p-5">
                <p className="text-xs font-medium text-neutral-500">Nasabah terdaftar</p>
                <p className="font-display mt-1 text-3xl font-extrabold text-neutral-900">
                  <CountUp value={stats.nasabah} kind="int" />
                </p>
              </div>
            </RevealItem>
            <RevealItem>
              <div className="nb-card p-5">
                <p className="text-xs font-medium text-neutral-500">Plastik terselamatkan</p>
                <p className="font-display mt-1 text-3xl font-extrabold text-blue-700">
                  <CountUp value={stats.kg} kind="kg" />
                </p>
              </div>
            </RevealItem>
            <RevealItem>
              <div className="nb-card p-5">
                <p className="text-xs font-medium text-neutral-500">Struk setoran</p>
                <p className="font-display mt-1 text-3xl font-extrabold text-neutral-900">
                  <CountUp value={stats.setoran} kind="int" />
                </p>
              </div>
            </RevealItem>
          </RevealGroup>
        </div>
      </section>

      {/* ============ MARQUEE ============ */}
      <section className="border-y-2 border-ink bg-surface py-4">
        <Marquee>
          {marqueeLabels.map((label) => (
            <span key={label} className="font-display text-sm font-extrabold uppercase tracking-wider text-neutral-500">
              {label} Â·
            </span>
          ))}
        </Marquee>
      </section>

      {/* ============ FITUR ============ */}
      <section id="fitur" className="mx-auto max-w-5xl px-4 py-16">
        <Reveal>
          <h2 className="font-display text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl">
            Fitur lengkap satu siklus daur ulang
          </h2>
          <p className="mt-2 max-w-xl text-sm text-neutral-600">
            Dari timbangan setoran sampai laporan offtaker â€” semua tercatat, berjenjang, dan bisa
            diaudit.
          </p>
        </Reveal>
        <RevealGroup className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <RevealItem key={f.title}>
              <div className="nb-card h-full p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-ink bg-emerald-200 text-ink">
                  <NavIcon name={f.icon} className="h-5 w-5" />
                </span>
                <h3 className="mt-3 text-sm font-bold text-neutral-900">{f.title}</h3>
                <p className="mt-1 text-xs text-neutral-500">{f.desc}</p>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>
      </section>

      {/* ============ CARA KERJA ============ */}
      <section className="border-t border-neutral-200 bg-surface">
        <div className="mx-auto max-w-5xl px-4 py-16">
          <Reveal>
            <h2 className="font-display text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-3xl">
              Cara kerja
            </h2>
          </Reveal>
          <RevealGroup className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s) => (
              <RevealItem key={s.n}>
                <div className="nb-card h-full p-5">
                  <p className="font-display text-2xl font-extrabold text-blue-600">{s.n}</p>
                  <h3 className="mt-2 text-sm font-bold text-neutral-900">{s.title}</h3>
                  <p className="mt-1 text-xs text-neutral-500">{s.desc}</p>
                </div>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </section>

      {/* ============ CTA + FOOTER ============ */}
      <section className="mx-auto max-w-5xl px-4 py-16">
        <Reveal>
          <div className="nb-card flex flex-col items-start justify-between gap-4 p-8 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-xl font-extrabold tracking-tight text-neutral-900 sm:text-2xl">
                Siap mendaur ulang?
              </h2>
              <p className="mt-1 text-sm text-neutral-600">
                Masuk dengan nomor WhatsApp / email & kata sandi akun kamu.
              </p>
            </div>
            <Link href="/login">
              <PrimaryButton className="px-6 py-3 text-base">Masuk</PrimaryButton>
            </Link>
          </div>
        </Reveal>
        <p className="mt-8 text-center text-xs text-neutral-400">
          PT. Majestic Buana Group â€” Daur Ulang Plastik Â· Bank Sampah ERP
        </p>
      </section>
    </main>
  );
}

