import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { formatIDR, formatKg, formatDateTimeWIB } from "@/lib/format";
import { PageHeader, Badge, Table, Th, Td, EmptyRow, SecondaryButton } from "@/components/ui";

export const metadata = { title: "Setoran" };

export default async function SetoranListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; from?: string; to?: string; status?: string }>;
}) {
  await requireAdmin("setoran");
  const sp = await searchParams;
  const q = sp.q?.trim();
  const status = sp.status ?? "all";

  const from = sp.from ? new Date(`${sp.from}T00:00:00`) : null;
  const to = sp.to ? new Date(`${sp.to}T23:59:59.999`) : null;

  const rows = await db.orm.public.DepositTransaction
    .where((t) =>
      and(
        ...(from ? [t.trxDate.gte(from)] : []),
        ...(to ? [t.trxDate.lte(to)] : []),
        ...(q ? [t.trxNo.ilike(`%${q}%`)] : []),
        ...(status === "aktif" ? [t.deletedAt.isNull()] : []),
        ...(status === "batal" ? [t.deletedAt.isNotNull()] : []),
      ),
    )
    .include("nasabah")
    .orderBy((t) => t.trxDate.desc())
    .limit(100)
    .all();

  // Nama nasabah (2 langkah: profil â†’ user)
  const userIds = [...new Set(rows.map((r) => r.nasabah.userId))];
  const users = userIds.length
    ? await db.orm.public.User.where((u) => u.id.in(userIds)).all()
    : [];
  const userMap = new Map(users.map((u) => [u.id, u.name]));

  return (
    <div>
      <PageHeader
        title="Setoran Sampah"
        description="Riwayat struk setoran (100 terakhir). Filter per periode / no. struk / status."
        action={
          <Link href="/admin/setoran/baru">
            <SecondaryButton>+ Setoran Baru</SecondaryButton>
          </Link>
        }
      />

      <form className="mb-3 flex flex-wrap items-end gap-2">
        <input name="q" defaultValue={q ?? ""} placeholder="No. strukâ€¦" className="w-40 rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-emerald-500" />
        <label className="text-xs text-neutral-500">
          Dari <input type="date" name="from" defaultValue={sp.from ?? ""} className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm" />
        </label>
        <label className="text-xs text-neutral-500">
          s/d <input type="date" name="to" defaultValue={sp.to ?? ""} className="rounded-lg border border-neutral-300 px-2 py-1.5 text-sm" />
        </label>
        <select name="status" defaultValue={status} className="rounded-lg border border-neutral-300 px-2 py-2 text-sm">
          <option value="all">Semua status</option>
          <option value="aktif">Aktif</option>
          <option value="batal">Dibatalkan</option>
        </select>
        <SecondaryButton type="submit">Filter</SecondaryButton>
      </form>

      <Table>
        <thead>
          <tr>
            <Th>No. Struk</Th>
            <Th>Tanggal</Th>
            <Th>Nasabah</Th>
            <Th>Berat</Th>
            <Th>Nilai</Th>
            <Th>Status</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <Td className="font-medium">{r.trxNo}</Td>
              <Td>{formatDateTimeWIB(r.trxDate)}</Td>
              <Td>{userMap.get(r.nasabah.userId) ?? r.nasabah.accountNo}</Td>
              <Td>{formatKg(Number(r.totalWeightKg))}</Td>
              <Td>{formatIDR(Number(r.totalAmount))}</Td>
              <Td>
                {r.deletedAt ? <Badge tone="red">Dibatalkan</Badge>
                  : r.reversedOfId ? <Badge tone="blue">Koreksi</Badge>
                  : <Badge tone="green">Aktif</Badge>}
              </Td>
              <Td>
                <Link href={`/admin/setoran/${r.id}`} className="text-xs font-medium text-blue-700 hover:underline">
                  Detail â†’
                </Link>
              </Td>
            </tr>
          ))}
          {rows.length === 0 ? <EmptyRow colSpan={7} text="Tidak ada setoran." /> : null}
        </tbody>
      </Table>
    </div>
  );
}

