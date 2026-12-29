import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { formatIDR, formatDateTimeWIB } from "@/lib/format";
import { PageHeader, Badge, Table, Th, Td, EmptyRow } from "@/components/ui";
import { RowActions } from "./row-actions";

export const metadata = { title: "Penarikan" };

const STATUS_TONE: Record<string, "amber" | "blue" | "green" | "red"> = {
  DIAJUKAN: "amber",
  DIPROSES: "blue",
  SELESAI: "green",
  DITOLAK: "red",
};

export default async function PenarikanPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  await requireAdmin("penarikan");
  const sp = await searchParams;
  const status = sp.status ?? "all";

  const rows = await db.orm.public.WithdrawalRequest
    .where((w) =>
      status === "all"
        ? w.id.isNotNull() // "semua" â€” filter selalu-true (uuid tidak bisa dibandingkan string kosong)
        : w.status.eq(status as "DIAJUKAN" | "DIPROSES" | "SELESAI" | "DITOLAK"),
    )
    .include("nasabah")
    .orderBy((w) => w.createdAt.desc())
    .limit(100)
    .all();

  const userIds = [...new Set(rows.map((r) => r.nasabah.userId))];
  const users = userIds.length
    ? await db.orm.public.User.where((u) => u.id.in(userIds)).all()
    : [];
  const userMap = new Map(users.map((u) => [u.id, u.name]));

  const tabs: Array<{ key: string; label: string }> = [
    { key: "all", label: "Semua" },
    { key: "DIAJUKAN", label: "Diajukan" },
    { key: "DIPROSES", label: "Diproses" },
    { key: "SELESAI", label: "Selesai" },
    { key: "DITOLAK", label: "Ditolak" },
  ];

  return (
    <div>
      <PageHeader
        title="Penarikan Saldo"
        description="Diajukan â†’ Diproses â†’ Selesai/Ditolak. Bukti transfer/kwitansi diunggah saat diselesaikan."
      />

      <div className="mb-3 flex flex-wrap gap-1.5">
        {tabs.map((t) => {
          const active = status === t.key;
          const href = t.key === "all" ? "/admin/penarikan" : `/admin/penarikan?status=${t.key}`;
          return (
            <a
              key={t.key}
              href={href}
              className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                active ? "border-2 border-ink bg-blue-200 text-ink shadow-sm" : "border-2 border-ink bg-surface text-ink hover:bg-neutral-100"
              }`}
            >
              {t.label}
            </a>
          );
        })}
      </div>

      <Table>
        <thead>
          <tr>
            <Th>No.</Th>
            <Th>Tanggal</Th>
            <Th>Nasabah</Th>
            <Th>Nominal</Th>
            <Th>Metode</Th>
            <Th>Status</Th>
            <Th>Catatan / Bukti</Th>
            <Th>Aksi</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((w) => (
            <tr key={w.id}>
              <Td className="font-medium">{w.trxNo}</Td>
              <Td>{formatDateTimeWIB(w.createdAt)}</Td>
              <Td>{userMap.get(w.nasabah.userId) ?? w.nasabah.accountNo}</Td>
              <Td>{formatIDR(Number(w.amount))}</Td>
              <Td>{w.method === "TRANSFER" ? "Transfer" : "Tunai"}</Td>
              <Td><Badge tone={STATUS_TONE[w.status] ?? "neutral"}>{w.status}</Badge></Td>
              <Td className="max-w-[220px] text-xs text-neutral-500">
                {w.rejectNote ? `Ditolak: ${w.rejectNote}` : w.note ?? "â€”"}
                {w.proofUrl ? (
                  <>
                    {" Â· "}
                    <a href={w.proofUrl} target="_blank" className="text-blue-700 underline">
                      bukti
                    </a>
                  </>
                ) : null}
              </Td>
              <Td>
                {w.status === "DIAJUKAN" ? <RowActions id={w.id} mode="diajukan" />
                  : w.status === "DIPROSES" ? <RowActions id={w.id} mode="diproses" />
                  : "â€”"}
              </Td>
            </tr>
          ))}
          {rows.length === 0 ? <EmptyRow colSpan={8} text="Tidak ada pengajuan." /> : null}
        </tbody>
      </Table>
    </div>
  );
}

