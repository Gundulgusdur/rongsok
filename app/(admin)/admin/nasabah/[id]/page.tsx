import Link from "next/link";
import { notFound } from "next/navigation";
import { isUuid } from "@/lib/uuid";
import { requireAdmin } from "@/lib/dal";
import { getRoleByName } from "@/lib/roles";
import { db } from "@/prisma/db";
import { formatIDR, formatKg, formatDateTimeWIB } from "@/lib/format";
import { PageHeader, Card, Badge, Table, Th, Td, EmptyRow, SecondaryButton } from "@/components/ui";
import { NasabahAdminActions } from "./admin-actions";

export const metadata = { title: "Detail Nasabah" };

const WITHDRAWAL_TONE: Record<string, "amber" | "blue" | "green" | "red"> = {
  DIAJUKAN: "amber",
  DIPROSES: "blue",
  SELESAI: "green",
  DITOLAK: "red",
};

export default async function NasabahDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("nasabah");
  const { id } = await params;
  if (!isUuid(id)) notFound(); // slug non-uuid → 404, bukan error uuid

  const user = await db.orm.public.User.where({ id }).include("profile").first();
  const userRole = user ? await getRoleByName(user.role) : null;
  if (!user || !userRole || userRole.area !== "PORTAL") notFound();
  const profile = user.profile;

  const [ledgers, deposits, withdrawals] = await Promise.all([
    profile
      ? db.orm.public.WalletLedger
          .where({ nasabahId: id })
          .orderBy((l) => l.createdAt.desc())
          .limit(50)
          .all()
      : Promise.resolve([]),
    db.orm.public.DepositTransaction
      .where({ nasabahId: id })
      .include("items")
      .orderBy((t) => t.trxDate.desc())
      .limit(20)
      .all(),
    db.orm.public.WithdrawalRequest
      .where({ nasabahId: id })
      .orderBy((t) => t.createdAt.desc())
      .limit(20)
      .all(),
  ]);

  // Peta nama kategori untuk rincian item
  const catIds = [...new Set(deposits.flatMap((d) => d.items.map((i) => i.categoryId)))];
  const cats = catIds.length
    ? await db.orm.public.PlasticCategory.where((c) => c.id.in(catIds)).all()
    : [];
  const catMap = new Map(cats.map((c) => [c.id, c.name]));

  return (
    <div className="space-y-4">
      <PageHeader
        title={user.name}
        description={profile ? `Rekening ${profile.accountNo} · bergabung ${formatDateTimeWIB(profile.joinedAt)}` : "Profil belum dibuat"}
        action={
          <Link href="/admin/nasabah">
            <SecondaryButton>← Daftar Nasabah</SecondaryButton>
          </Link>
        }
      />

      <div className="grid gap-3 lg:grid-cols-2">
        <Card>
          <h2 className="mb-2 text-sm font-semibold">Profil</h2>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
            <dt className="text-neutral-400">No. WA</dt><dd>{user.phone}</dd>
            <dt className="text-neutral-400">Email</dt><dd>{user.email ?? "—"}</dd>
            <dt className="text-neutral-400">NIK</dt><dd>{profile?.nik ?? "—"}</dd>
            <dt className="text-neutral-400">Alamat</dt><dd>{profile?.address ?? "—"}</dd>
            <dt className="text-neutral-400">Kecamatan</dt><dd>{profile?.kecamatan ?? "—"}</dd>
            <dt className="text-neutral-400">Bank</dt><dd>{profile?.bankName ?? "—"} {profile?.bankAccountNo ?? ""}</dd>
            <dt className="text-neutral-400">Pencairan default</dt><dd>{profile?.defaultMethod === "TRANSFER" ? "Transfer" : "Tunai"}</dd>
            <dt className="text-neutral-400">Status akun</dt>
            <dd>{user.status === "ACTIVE" ? <Badge tone="green">Aktif</Badge> : <Badge tone="amber">{user.status}</Badge>}</dd>
          </dl>
          <div className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm">
            Saldo tabungan: <strong>{formatIDR(Number(profile?.balance ?? 0))}</strong>
          </div>
        </Card>

        <Card>
          <h2 className="mb-2 text-sm font-semibold">Aksi Admin</h2>
          <NasabahAdminActions userId={user.id} isActive={user.status === "ACTIVE"} />
        </Card>
      </div>

      <div>
        <h2 className="mb-2 text-sm font-semibold">Buku Besar Saldo (50 terakhir)</h2>
        <Table>
          <thead>
            <tr><Th>Waktu</Th><Th>Jenis</Th><Th>Ref</Th><Th>Nominal</Th><Th>Saldo Setelah</Th><Th>Keterangan</Th></tr>
          </thead>
          <tbody>
            {ledgers.map((l) => (
              <tr key={l.id}>
                <Td>{formatDateTimeWIB(l.createdAt)}</Td>
                <Td>
                  <Badge tone={l.type === "CREDIT" ? "green" : l.type === "DEBIT" ? "red" : "amber"}>{l.type}</Badge>
                </Td>
                <Td className="text-neutral-500">{l.refType}</Td>
                <Td>{formatIDR(Number(l.amount))}</Td>
                <Td>{formatIDR(Number(l.balanceAfter))}</Td>
                <Td className="text-neutral-500">{l.reason ?? l.note ?? "—"}</Td>
              </tr>
            ))}
            {ledgers.length === 0 ? <EmptyRow colSpan={6} text="Belum ada mutasi." /> : null}
          </tbody>
        </Table>
      </div>

      <div>
        <h2 className="mb-2 text-sm font-semibold">Setoran (20 terakhir)</h2>
        <Table>
          <thead>
            <tr><Th>No. Struk</Th><Th>Tanggal</Th><Th>Item</Th><Th>Berat</Th><Th>Nilai</Th><Th>Status</Th></tr>
          </thead>
          <tbody>
            {deposits.map((d) => (
              <tr key={d.id}>
                <Td>
                  <Link href={`/admin/setoran/${d.id}`} className="font-medium text-emerald-700 hover:underline">
                    {d.trxNo}
                  </Link>
                </Td>
                <Td>{formatDateTimeWIB(d.trxDate)}</Td>
                <Td className="text-xs text-neutral-500">
                  {d.items.map((i) => `${catMap.get(i.categoryId) ?? "?"} ${formatKg(Number(i.weightKg))}`).join(", ") || "—"}
                </Td>
                <Td>{formatKg(Number(d.totalWeightKg))}</Td>
                <Td>{formatIDR(Number(d.totalAmount))}</Td>
                <Td>
                  {d.deletedAt ? <Badge tone="red">Dibatalkan</Badge>
                    : d.reversedOfId ? <Badge tone="blue">Koreksi</Badge>
                    : <Badge tone="green">Aktif</Badge>}
                </Td>
              </tr>
            ))}
            {deposits.length === 0 ? <EmptyRow colSpan={6} text="Belum ada setoran." /> : null}
          </tbody>
        </Table>
      </div>

      <div>
        <h2 className="mb-2 text-sm font-semibold">Penarikan (20 terakhir)</h2>
        <Table>
          <thead>
            <tr><Th>No.</Th><Th>Tanggal</Th><Th>Nominal</Th><Th>Metode</Th><Th>Status</Th><Th>Catatan</Th></tr>
          </thead>
          <tbody>
            {withdrawals.map((w) => (
              <tr key={w.id}>
                <Td className="font-medium">{w.trxNo}</Td>
                <Td>{formatDateTimeWIB(w.createdAt)}</Td>
                <Td>{formatIDR(Number(w.amount))}</Td>
                <Td>{w.method === "TRANSFER" ? "Transfer" : "Tunai"}</Td>
                <Td><Badge tone={WITHDRAWAL_TONE[w.status] ?? "neutral"}>{w.status}</Badge></Td>
                <Td className="text-xs text-neutral-500">{w.rejectNote ?? w.note ?? "—"}</Td>
              </tr>
            ))}
            {withdrawals.length === 0 ? <EmptyRow colSpan={6} text="Belum ada penarikan." /> : null}
          </tbody>
        </Table>
      </div>
    </div>
  );
}