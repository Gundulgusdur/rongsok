import { requireNasabah } from "@/lib/dal";
import { db } from "@/prisma/db";
import { formatIDR, formatDateTimeWIB } from "@/lib/format";
import { PageHeader, Card, Badge, Table, Th, Td, EmptyRow } from "@/components/ui";
import { TarikForm } from "./tarik-form";

export const metadata = { title: "Tarik Saldo" };

const STATUS_TONE: Record<string, "amber" | "blue" | "green" | "red"> = {
  DIAJUKAN: "amber",
  DIPROSES: "blue",
  SELESAI: "green",
  DITOLAK: "red",
};

export default async function PortalTarikPage() {
  const { user, profile } = await requireNasabah("tarik");

  if (!profile) {
    return (
      <div>
        <PageHeader title="Tarik Saldo" />
        <Card><p className="text-sm text-neutral-500">Profil penabung belum dibuat oleh Admin.</p></Card>
      </div>
    );
  }

  const withdrawals = await db.orm.public.WithdrawalRequest
    .where({ nasabahId: user.id })
    .orderBy((w) => w.createdAt.desc())
    .limit(20)
    .all();

  return (
    <div className="space-y-4">
      <PageHeader title="Tarik Saldo" description="Ajukan pencairan â€” status dipantau admin." />

      <TarikForm balance={Number(profile.balance)} />

      <section>
        <h2 className="mb-2 text-sm font-semibold">Pengajuan Saya ({withdrawals.length})</h2>
        <Table>
          <thead>
            <tr><Th>No.</Th><Th>Tanggal</Th><Th>Nominal</Th><Th>Metode</Th><Th>Status</Th><Th>Bukti</Th></tr>
          </thead>
          <tbody>
            {withdrawals.map((w) => (
              <tr key={w.id}>
                <Td className="font-medium">{w.trxNo}</Td>
                <Td>{formatDateTimeWIB(w.createdAt)}</Td>
                <Td>{formatIDR(Number(w.amount))}</Td>
                <Td>{w.method === "TRANSFER" ? "Transfer" : "Tunai"}</Td>
                <Td><Badge tone={STATUS_TONE[w.status] ?? "neutral"}>{w.status}</Badge></Td>
                <Td>
                  {w.proofUrl ? (
                    <a href={w.proofUrl} target="_blank" className="text-xs text-blue-700 underline">
                      lihat
                    </a>
                  ) : (
                    "â€”"
                  )}
                </Td>
              </tr>
            ))}
            {withdrawals.length === 0 ? <EmptyRow colSpan={6} text="Belum ada pengajuan." /> : null}
          </tbody>
        </Table>
      </section>
    </div>
  );
}

