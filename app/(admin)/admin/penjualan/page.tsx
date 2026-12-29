import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { formatIDR, formatKg, formatDateTimeWIB } from "@/lib/format";
import { PageHeader, Badge, Table, Th, Td, EmptyRow, SecondaryButton } from "@/components/ui";

export const metadata = { title: "Penjualan" };

const SHIP_TONE: Record<string, "amber" | "blue" | "green"> = {
  DISPATCHED: "amber",
  RECEIVED: "blue",
  RECONCILED: "blue",
  INVOICED: "green",
};

export default async function PenjualanPage() {
  await requireAdmin("penjualan");

  const [shipments, invoices, offtakers] = await Promise.all([
    db.orm.public.OfftakerShipment
      .orderBy((s) => s.sentDate.desc())
      .limit(30)
      .all(),
    db.orm.public.Invoice
      .orderBy((i) => i.issuedDate.desc())
      .limit(30)
      .all(),
    db.orm.public.Offtaker.all(),
  ]);

  const offtakerMap = new Map(offtakers.map((o) => [o.id, o]));
  const shipmentMap = new Map(shipments.map((s) => [s.id, s]));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Penjualan Offtaker"
        description="Surat jalan, rekonsiliasi, faktur, dan pembayaran â€” semua 100% terserap offtaker."
        action={
          <div className="flex gap-2">
            <Link href="/admin/penjualan/offtaker"><SecondaryButton>ðŸ¢ Master Offtaker</SecondaryButton></Link>
            <Link href="/admin/penjualan/baru"><SecondaryButton>+ Surat Jalan</SecondaryButton></Link>
          </div>
        }
      />

      <section>
        <h2 className="mb-2 text-sm font-semibold">Pengiriman (30 terakhir)</h2>
        <Table>
          <thead>
            <tr>
              <Th>No. SJ</Th><Th>Tanggal</Th><Th>Offtaker</Th><Th>Kirim</Th><Th>Terima</Th>
              <Th>Ekspedisi/kg</Th><Th>Status</Th><Th />
            </tr>
          </thead>
          <tbody>
            {shipments.map((s) => (
              <tr key={s.id}>
                <Td className="font-medium">{s.sjNo}</Td>
                <Td>{formatDateTimeWIB(s.sentDate)}</Td>
                <Td>{offtakerMap.get(s.offtakerId)?.name ?? "â€”"}</Td>
                <Td>{formatKg(Number(s.sentWeightKg))}</Td>
                <Td>{s.receivedWeightKg !== null ? formatKg(Number(s.receivedWeightKg)) : "â€”"}</Td>
                <Td>{formatIDR(Number(s.freightPerKg))}/kg</Td>
                <Td><Badge tone={SHIP_TONE[s.status] ?? "neutral"}>{s.status}</Badge></Td>
                <Td>
                  <Link href={`/admin/penjualan/${s.id}`} className="text-xs font-medium text-blue-700 hover:underline">
                    Detail â†’
                  </Link>
                </Td>
              </tr>
            ))}
            {shipments.length === 0 ? <EmptyRow colSpan={8} text="Belum ada pengiriman." /> : null}
          </tbody>
        </Table>
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold">Faktur (30 terakhir)</h2>
        <Table>
          <thead>
            <tr>
              <Th>No. Faktur</Th><Th>Tanggal</Th><Th>Offtaker</Th><Th>SJ</Th>
              <Th>Total</Th><Th>Dibayar</Th><Th>Status</Th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((inv) => (
              <tr key={inv.id}>
                <Td className="font-medium">{inv.invNo}</Td>
                <Td>{formatDateTimeWIB(inv.issuedDate)}</Td>
                <Td>{offtakerMap.get(inv.offtakerId)?.name ?? "â€”"}</Td>
                <Td>{inv.shipmentId ? shipmentMap.get(inv.shipmentId)?.sjNo ?? "â€”" : "â€”"}</Td>
                <Td>{formatIDR(Number(inv.totalAmount))}</Td>
                <Td>{formatIDR(Number(inv.paidAmount))}</Td>
                <Td><Badge tone={inv.status === "PAID" ? "green" : "amber"}>{inv.status}</Badge></Td>
              </tr>
            ))}
            {invoices.length === 0 ? <EmptyRow colSpan={7} text="Belum ada faktur." /> : null}
          </tbody>
        </Table>
      </section>
    </div>
  );
}

