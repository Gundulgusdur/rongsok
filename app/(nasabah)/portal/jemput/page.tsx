import { requireNasabah } from "@/lib/dal";
import { db } from "@/prisma/db";
import { formatKg, formatDateTimeWIB } from "@/lib/format";
import { PageHeader, Card, Badge } from "@/components/ui";
import { PickupForm } from "./pickup-form";

export const metadata = { title: "Penjemputan" };

export default async function PortalJemputPage() {
  const { user } = await requireNasabah("jemput");

  const requests = await db.orm.public.PickupRequest
    .where({ nasabahId: user.id })
    .orderBy((r) => r.createdAt.desc())
    .limit(20)
    .all();

  return (
    <div className="space-y-4">
      <PageHeader title="Penjemputan" description="Ajukan penjemputan sampah ke rumahmu." />

      <PickupForm />

      <section>
        <h2 className="mb-2 text-sm font-semibold">Riwayat Pengajuan ({requests.length})</h2>
        <div className="space-y-2">
          {requests.map((r) => (
            <div key={r.id} className="rounded-2xl border border-neutral-200 bg-white p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-medium">{formatKg(Number(r.estimatedWeightKg))}</span>
                {r.isCompleted ? (
                  <Badge tone="green">Selesai</Badge>
                ) : r.scheduledDate ? (
                  <Badge tone="blue">Dijadwalkan: {formatDateTimeWIB(r.scheduledDate)} WIB</Badge>
                ) : (
                  <Badge tone="amber">Menunggu jadwal</Badge>
                )}
              </div>
              <p className="mt-1 text-xs text-neutral-500">{r.pickupAddress}</p>
              {r.note ? <p className="text-xs text-neutral-400">Catatan: {r.note}</p> : null}
              <p className="mt-1 text-[10px] text-neutral-400">{formatDateTimeWIB(r.createdAt)} WIB</p>
            </div>
          ))}
          {requests.length === 0 ? (
            <Card><p className="text-sm text-neutral-400">Belum ada pengajuan.</p></Card>
          ) : null}
        </div>
      </section>
    </div>
  );
}