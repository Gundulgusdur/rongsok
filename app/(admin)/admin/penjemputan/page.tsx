import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { formatKg, formatDateWIB, dateKeyWIB } from "@/lib/format";
import { PageHeader, Badge, Table, Th, Td, EmptyRow, SecondaryButton } from "@/components/ui";
import { ScheduleForm, CompleteForm } from "./pickup-forms";
import Link from "next/link";

export const metadata = { title: "Penjemputan" };

export default async function PenjemputanPage() {
  await requireAdmin("penjemputan");

  const requests = await db.orm.public.PickupRequest
    .include("nasabah")
    .orderBy((r) => r.createdAt.desc())
    .limit(50)
    .all();

  const userIds = [...new Set(requests.map((r) => r.nasabah.userId))];
  const users = userIds.length
    ? await db.orm.public.User.where((u) => u.id.in(userIds)).all()
    : [];
  const userMap = new Map(users.map((u) => [u.id, u]));

  const pending = requests.filter((r) => !r.isCompleted && !r.scheduledDate);
  const scheduled = requests.filter((r) => !r.isCompleted && r.scheduledDate);
  const done = requests.filter((r) => r.isCompleted);

  const renderRow = (r: (typeof requests)[number], showActions: "schedule" | "complete" | null) => {
    const u = userMap.get(r.nasabah.userId);
    return (
      <tr key={r.id}>
        <Td className="font-medium">{u?.name ?? "â€”"}</Td>
        <Td>{u?.phone ?? r.nasabah.accountNo}</Td>
        <Td>{formatKg(Number(r.estimatedWeightKg))}</Td>
        <Td className="max-w-[220px] text-xs text-neutral-500">{r.pickupAddress}</Td>
        <Td>{r.scheduledDate ? formatDateWIB(r.scheduledDate) : <Badge tone="amber">Belum dijadwalkan</Badge>}</Td>
        <Td>
          {showActions === "schedule" ? <ScheduleForm id={r.id} defaultDate={r.scheduledDate ? dateKeyWIB(r.scheduledDate) : undefined} />
            : showActions === "complete" ? <CompleteForm id={r.id} />
            : <Badge tone="green">Selesai</Badge>}
        </Td>
      </tr>
    );
  };

  const head = (
    <thead>
      <tr>
        <Th>Nasabah</Th><Th>Kontak</Th><Th>Estimasi</Th><Th>Alamat</Th><Th>Jadwal</Th><Th>Aksi</Th>
      </tr>
    </thead>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Penjemputan Sampah"
        description="Permintaan penjemputan dari nasabah + penyusunan jadwal (FR-C4)."
        action={
          <Link href="/admin/nasabah">
            <SecondaryButton>â† Nasabah</SecondaryButton>
          </Link>
        }
      />

      <section>
        <h2 className="mb-2 text-sm font-semibold">Menunggu Jadwal ({pending.length})</h2>
        <Table>
          {head}
          <tbody>
            {pending.map((r) => renderRow(r, "schedule"))}
            {pending.length === 0 ? <EmptyRow colSpan={6} text="Tidak ada." /> : null}
          </tbody>
        </Table>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold">Terjadwal ({scheduled.length})</h2>
        <Table>
          {head}
          <tbody>
            {scheduled.map((r) => renderRow(r, "complete"))}
            {scheduled.length === 0 ? <EmptyRow colSpan={6} text="Tidak ada." /> : null}
          </tbody>
        </Table>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold">Selesai ({done.length})</h2>
        <Table>
          {head}
          <tbody>
            {done.map((r) => renderRow(r, null))}
            {done.length === 0 ? <EmptyRow colSpan={6} text="Belum ada." /> : null}
          </tbody>
        </Table>
      </section>
    </div>
  );
}

