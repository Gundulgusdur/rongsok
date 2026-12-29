import { requireNasabah } from "@/lib/dal";
import { db } from "@/prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { formatIDR, formatKg, formatDateTimeWIB } from "@/lib/format";
import { PageHeader, Card, Badge, Table, Th, Td, EmptyRow } from "@/components/ui";

export const metadata = { title: "Riwayat" };

const WITHDRAWAL_TONE: Record<string, "amber" | "blue" | "green" | "red"> = {
  DIAJUKAN: "amber",
  DIPROSES: "blue",
  SELESAI: "green",
  DITOLAK: "red",
};

export default async function PortalRiwayatPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const { user, profile } = await requireNasabah("riwayat");
  const sp = await searchParams;

  if (!profile) {
    return (
      <div>
        <PageHeader title="Riwayat" />
        <Card><p className="text-sm text-neutral-500">Profil penabung belum dibuat oleh Admin.</p></Card>
      </div>
    );
  }

  const from = sp.from ? new Date(`${sp.from}T00:00:00`) : null;
  const to = sp.to ? new Date(`${sp.to}T23:59:59.999`) : null;

  const deposits = await db.orm.public.DepositTransaction
    .where((t) =>
      and(
        t.nasabahId.eq(user.id),
        t.deletedAt.isNull(),
        ...(from ? [t.trxDate.gte(from)] : []),
        ...(to ? [t.trxDate.lte(to)] : []),
      ),
    )
    .orderBy((t) => t.trxDate.desc())
    .limit(50)
    .all();

  const withdrawals = await db.orm.public.WithdrawalRequest
    .where({ nasabahId: user.id })
    .orderBy((w) => w.createdAt.desc())
    .limit(50)
    .all();

  // Rincian item per struk (2 langkah: items â†’ kategori)
  const trxIds = deposits.map((d) => d.id);
  const items = trxIds.length
    ? await db.orm.public.DepositItem.where((i) => i.transactionId.in(trxIds)).all()
    : [];
  const itemByTrx = new Map<string, typeof items>();
  for (const it of items) {
    const list = itemByTrx.get(it.transactionId) ?? [];
    list.push(it);
    itemByTrx.set(it.transactionId, list);
  }
  const cats = items.length
    ? await db.orm.public.PlasticCategory
        .where((c) => c.id.in([...new Set(items.map((i) => i.categoryId))]))
        .all()
    : [];
  const catMap = new Map(cats.map((c) => [c.id, c]));

  return (
    <div className="space-y-5">
      <PageHeader title="Riwayat Setoran & Penarikan" description="Filter per periode di bawah ini." />

      <form className="grid gap-2 sm:flex sm:flex-wrap sm:items-end">
        <label className="block text-xs text-neutral-500">
          Dari
          <input
            type="date"
            name="from"
            defaultValue={sp.from ?? ""}
            className="mt-1 w-full rounded-xl border border-neutral-300 bg-surface px-3 py-2.5 text-base sm:mt-0 sm:w-auto sm:text-sm"
          />
        </label>
        <label className="block text-xs text-neutral-500">
          s/d
          <input
            type="date"
            name="to"
            defaultValue={sp.to ?? ""}
            className="mt-1 w-full rounded-xl border border-neutral-300 bg-surface px-3 py-2.5 text-base sm:mt-0 sm:w-auto sm:text-sm"
          />
        </label>
        <button
          type="submit"
          className="rounded-xl border-2 border-ink bg-blue-200 px-4 py-2.5 text-sm font-bold text-ink shadow-sm transition hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 active:shadow-sm sm:w-auto sm:py-2 sm:text-xs"
        >
          Filter
        </button>
      </form>

      <section>
        <h2 className="mb-2 text-sm font-semibold">Setoran ({deposits.length})</h2>
        <div className="space-y-2">
          {deposits.map((d) => {
            const dItems = itemByTrx.get(d.id) ?? [];
            return (
              <details key={d.id} className="nb-card p-3">
                <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 text-sm">
                  <span className="font-medium">{d.trxNo}</span>
                  <span className="text-neutral-500">{formatDateTimeWIB(d.trxDate)}</span>
                  <span>
                    {formatKg(Number(d.totalWeightKg))} Â·{" "}
                    <strong className="text-blue-700">{formatIDR(Number(d.totalAmount))}</strong>
                  </span>
                </summary>
                <div className="mt-2 space-y-1 border-t border-neutral-100 pt-2 text-xs text-neutral-600">
                  {dItems.map((i) => (
                    <p key={i.id} className="flex justify-between gap-2">
                      <span>
                        {catMap.get(i.categoryId)?.name ?? "?"} â€” {formatKg(Number(i.weightKg))} Ã—{" "}
                        {formatIDR(Number(i.unitPrice))}
                        {Number(i.discountPct) > 0 ? ` (potong ${Number(i.discountPct)}%)` : ""}
                        {i.conditionNote ? ` Â· ${i.conditionNote}` : ""}
                      </span>
                      <span>{formatIDR(Number(i.subtotal))}</span>
                    </p>
                  ))}
                </div>
              </details>
            );
          })}
          {deposits.length === 0 ? (
            <Card><p className="text-sm text-neutral-400">Belum ada setoran.</p></Card>
          ) : null}
        </div>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold">Penarikan ({withdrawals.length})</h2>
        <Table>
          <thead>
            <tr><Th>No.</Th><Th>Tanggal</Th><Th>Nominal</Th><Th>Metode</Th><Th>Status</Th></tr>
          </thead>
          <tbody>
            {withdrawals.map((w) => (
              <tr key={w.id}>
                <Td className="font-medium">{w.trxNo}</Td>
                <Td>{formatDateTimeWIB(w.createdAt)}</Td>
                <Td>{formatIDR(Number(w.amount))}</Td>
                <Td>{w.method === "TRANSFER" ? "Transfer" : "Tunai"}</Td>
                <Td><Badge tone={WITHDRAWAL_TONE[w.status] ?? "neutral"}>{w.status}</Badge></Td>
              </tr>
            ))}
            {withdrawals.length === 0 ? <EmptyRow colSpan={5} text="Belum ada penarikan." /> : null}
          </tbody>
        </Table>
      </section>
    </div>
  );
}

