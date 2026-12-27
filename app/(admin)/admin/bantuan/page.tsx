import { requireAdmin } from "@/lib/dal";
import { GLOSSARY, GLOSSARY_GROUPS } from "@/lib/glossary";
import { PageHeader, Card, Badge } from "@/components/ui";
import { NavIcon } from "@/components/shell/nav-icons";

export const metadata = { title: "Bantuan & Glosarium" };

const FLOW = [
  { title: "Daftarkan akun", desc: "Admin membuat akun nasabah + nomor rekening tabungan (Akun & Role / Nasabah)." },
  { title: "Setor / jemput", desc: "Nasabah setor di lokasi (DROP_OFF) atau minta menjemput (PICKUP) → struk + saldo bertambah." },
  { title: "Sortasi", desc: "Bahan mentah (WH-RAW) dipilah per jenis & warna (WH-SORT) + residu." },
  { title: "Produksi", desc: "Batch cacah-cuci WH-SORT → WH-FG dengan rendemen & consumables tercatat." },
  { title: "Gudang & kemas", desc: "Stok FG diopname lalu dikemas per lot karung." },
  { title: "Penjualan", desc: "Surat jalan → rekonsiliasi offtaker → faktur → pembayaran (kas masuk)." },
  { title: "Penarikan", desc: "Nasabah mencairkan saldo: diajukan → diproses → selesai (debit + bukti)." },
  { title: "Keuangan & laporan", desc: "Kas operasional vs dana titipan; pengeluaran; laporan PDF/Excel; audit trail." },
];

export default async function BantuanPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await requireAdmin("bantuan");
  const { q } = await searchParams;
  const query = q?.trim().toLowerCase();

  const entries = Object.entries(GLOSSARY).filter(([, e]) =>
    query
      ? e.title.toLowerCase().includes(query) || e.body.toLowerCase().includes(query)
      : true,
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Bantuan & Glosarium"
        description="Terjemahan istilah ERP & akunting untuk orang awam — plus alur kerja end-to-end sistem."
      />

      <form className="flex max-w-sm gap-2">
        <input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Cari istilah… (mis. reversal, opname)"
          className="w-full rounded-xl border border-neutral-300 bg-surface px-3 py-2.5 text-base outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200 sm:text-sm"
        />
      </form>

      {/* Alur kerja */}
      <Card>
        <h2 className="mb-3 text-sm font-bold text-neutral-900">Alur Kerja End-to-End</h2>
        <ol className="grid gap-2 sm:grid-cols-2">
          {FLOW.map((f, i) => (
            <li key={f.title} className="flex gap-3 rounded-xl border border-neutral-200 p-3">
              <span className="font-display flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-xs font-extrabold text-white">
                {i + 1}
              </span>
              <div>
                <p className="text-sm font-semibold text-neutral-800">{f.title}</p>
                <p className="mt-0.5 text-xs text-neutral-500">{f.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </Card>

      {/* Glosarium per grup */}
      {GLOSSARY_GROUPS.map((g) => {
        const list = entries.filter(([, e]) => e.group === g.key);
        if (list.length === 0) return null;
        return (
          <section key={g.key}>
            <h2 className="mb-2 flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-neutral-500">
              <NavIcon name="bantuan" className="h-4 w-4" />
              {g.label}
              <Badge tone="neutral">{list.length}</Badge>
            </h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {list.map(([key, e]) => (
                <div key={key} className="nb-card p-4">
                  <p className="text-sm font-bold text-neutral-900">{e.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-neutral-600">{e.body}</p>
                </div>
              ))}
            </div>
          </section>
        );
      })}

      {entries.length === 0 ? (
        <Card>
          <p className="text-sm text-neutral-500">Tidak ada istilah yang cocok dengan pencarian.</p>
        </Card>
      ) : null}
    </div>
  );
}
