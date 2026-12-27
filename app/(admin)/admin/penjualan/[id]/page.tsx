import Link from "next/link";
import { notFound } from "next/navigation";
import { isUuid } from "@/lib/uuid";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { formatIDR, formatKg, formatDateTimeWIB } from "@/lib/format";
import { PageHeader, Card, Badge, Table, Th, Td, EmptyRow, SecondaryButton } from "@/components/ui";
import { TermHint } from "@/components/TermHint";
import { ReconcileForm, IssueInvoiceForm, PaymentForm } from "./detail-forms";

export const metadata = { title: "Detail Pengiriman" };

const SHIP_TONE: Record<string, "amber" | "blue" | "green"> = {
  DISPATCHED: "amber",
  RECEIVED: "blue",
  RECONCILED: "blue",
  INVOICED: "green",
};

export default async function ShipmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin("penjualan");
  const { id } = await params;
  if (!isUuid(id)) notFound(); // slug non-uuid → 404, bukan error uuid

  const shipment = await db.orm.public.OfftakerShipment.where({ id }).first();
  if (!shipment) notFound();

  const [offtaker, items, invoice] = await Promise.all([
    db.orm.public.Offtaker.where({ id: shipment.offtakerId }).first(),
    db.orm.public.ShipmentItem.where({ shipmentId: id }).all(),
    db.orm.public.Invoice.where({ shipmentId: id }).first(),
  ]);

  const catIds = [...new Set(items.map((i) => i.categoryId))];
  const cats = catIds.length
    ? await db.orm.public.PlasticCategory.where((c) => c.id.in(catIds)).all()
    : [];
  const catMap = new Map(cats.map((c) => [c.id, c.name]));

  const invPayments = invoice
    ? await db.orm.public.Payment.where((p) => and(p.invoiceId.eq(invoice.id))).all()
    : [];

  const billed =
    shipment.receivedWeightKg !== null
      ? Number(shipment.receivedWeightKg) - Number(shipment.qcDeduction)
      : null;

  return (
    <div className="space-y-4">
      <PageHeader
        title={`Surat Jalan ${shipment.sjNo}`}
        description={`${offtaker?.name ?? "?"} · ${formatDateTimeWIB(shipment.sentDate)}`}
        action={
          <div className="flex items-center gap-2">
            <Badge tone={SHIP_TONE[shipment.status] ?? "neutral"}>{shipment.status}</Badge>
            <Link href="/admin/penjualan">
              <SecondaryButton>← Daftar Penjualan</SecondaryButton>
            </Link>
          </div>
        }
      />

      <div className="grid gap-3 lg:grid-cols-2">
        <Card>
          <h2 className="mb-2 text-sm font-semibold">Manifest Muatan</h2>
          <Table>
            <thead>
              <tr><Th>Kategori</Th><Th>Lot</Th><Th>Karung</Th><Th>Bersih</Th><Th>Harga/kg</Th><Th>Subtotal</Th></tr>
            </thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.id}>
                  <Td className="font-medium">{catMap.get(i.categoryId) ?? "?"}</Td>
                  <Td>{i.lotNo ?? "—"}</Td>
                  <Td>{i.bags ?? "—"}</Td>
                  <Td>{formatKg(Number(i.netWeightKg))}</Td>
                  <Td>{i.unitPrice ? formatIDR(Number(i.unitPrice)) : "—"}</Td>
                  <Td>{i.subtotal ? formatIDR(Number(i.subtotal)) : "—"}</Td>
                </tr>
              ))}
              {items.length === 0 ? <EmptyRow colSpan={6} text="—" /> : null}
            </tbody>
          </Table>
          <div className="mt-3 space-y-1 text-sm">
            <p className="flex justify-between"><span className="text-neutral-500">Total berat kirim</span><strong>{formatKg(Number(shipment.sentWeightKg))}</strong></p>
            {shipment.receivedWeightKg !== null ? (
              <p className="flex justify-between"><span className="text-neutral-500">Berat terima offtaker</span><strong>{formatKg(Number(shipment.receivedWeightKg))}</strong></p>
            ) : null}
            {Number(shipment.qcDeduction) > 0 ? (
              <p className="flex justify-between text-red-600"><span>Potongan QC/kelembaban</span><span>−{formatKg(Number(shipment.qcDeduction))}</span></p>
            ) : null}
            {billed !== null ? (
              <p className="flex justify-between"><span className="text-neutral-500">Berat tertagih</span><strong>{formatKg(billed)}</strong></p>
            ) : null}
            <p className="flex justify-between text-xs text-neutral-400">
              <span>Ekspedisi: {formatIDR(Number(shipment.freightCost))} total → {formatIDR(Number(shipment.freightPerKg))}/kg</span>
            </p>
            {shipment.notes ? <p className="text-xs text-neutral-500">Catatan: {shipment.notes}</p> : null}
          </div>
        </Card>

        <div className="space-y-3">
          {shipment.receivedWeightKg === null || shipment.status === "DISPATCHED" || shipment.status === "RECEIVED" ? (
            <ReconcileForm shipmentId={shipment.id} sentWeightKg={Number(shipment.sentWeightKg)} />
          ) : null}

          {!invoice && shipment.receivedWeightKg !== null ? (
            <Card>
              <h2 className="mb-2 text-sm font-semibold">
                <TermHint term="faktur">Faktur</TermHint>
              </h2>
              <p className="mb-3 text-xs text-neutral-500">
                Total faktur = Σ subtotal × (berat tertagih ÷ berat kirim) — piutang sesuai pembayaran riil (FR-F4).
              </p>
              <IssueInvoiceForm shipmentId={shipment.id} />
            </Card>
          ) : null}

          {invoice ? (
            <Card>
              <h2 className="mb-2 text-sm font-semibold">Faktur {invoice.invNo}</h2>
              <div className="space-y-1 text-sm">
                <p className="flex justify-between"><span className="text-neutral-500">Total</span><strong>{formatIDR(Number(invoice.totalAmount))}</strong></p>
                <p className="flex justify-between"><span className="text-neutral-500">Dibayar</span><strong>{formatIDR(Number(invoice.paidAmount))}</strong></p>
                <p className="flex justify-between">
                  <span className="text-neutral-500">Status</span>
                  <Badge tone={invoice.status === "PAID" ? "green" : "amber"}>{invoice.status}</Badge>
                </p>
                {invoice.paymentDate ? (
                  <p className="flex justify-between text-xs text-neutral-400">
                    <span>Lunas sejak</span><span>{formatDateTimeWIB(invoice.paymentDate)}</span>
                  </p>
                ) : null}
                {invPayments.length > 0 ? (
                  <div className="mt-2 border-t border-neutral-100 pt-2">
                    {invPayments.map((p) => (
                      <p key={p.id} className="flex justify-between text-xs text-neutral-500">
                        <span>{formatDateTimeWIB(p.receivedDate)} · {p.method ?? "—"}</span>
                        <span>{formatIDR(Number(p.amount))}</span>
                      </p>
                    ))}
                  </div>
                ) : null}
              </div>
            </Card>
          ) : null}

          {invoice && invoice.status !== "PAID" ? (
            <PaymentForm
              invoiceId={invoice.id}
              shipmentId={shipment.id}
              remaining={Number(invoice.totalAmount) - Number(invoice.paidAmount)}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}