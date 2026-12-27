import Link from "next/link";
import { notFound } from "next/navigation";
import { isUuid } from "@/lib/uuid";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { and } from "@prisma/orm-postgres/orm-client";
import { listCatalog } from "@/lib/services/pricing";
import { formatIDR, formatKg, formatDateTimeWIB } from "@/lib/format";
import { PageHeader, Card, Badge, Table, Th, Td, EmptyRow, SecondaryButton } from "@/components/ui";
import { TermHint } from "@/components/TermHint";
import { KoreksiForm } from "./koreksi-form";

export const metadata = { title: "Detail Setoran" };

export default async function SetoranDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("setoran");
  const { id } = await params;
  if (!isUuid(id)) notFound(); // slug non-uuid → 404, bukan error uuid

  const deposit = await db.orm.public.DepositTransaction.where({ id }).first();
  if (!deposit) notFound();

  const [items, profile, ledger] = await Promise.all([
    db.orm.public.DepositItem.where({ transactionId: id }).all(),
    db.orm.public.NasabahProfile.where({ userId: deposit.nasabahId }).include("user").first(),
    db.orm.public.WalletLedger
      .where((l) => and(l.refType.eq("DEPOSIT"), l.refId.eq(id), l.type.eq("CREDIT")))
      .first(),
  ]);

  const catIds = [...new Set(items.map((i) => i.categoryId))];
  const cats = catIds.length
    ? await db.orm.public.PlasticCategory.where((c) => c.id.in(catIds)).all()
    : [];
  const catMap = new Map(cats.map((c) => [c.id, c.name]));

  // Katalog SORTED aktif untuk form koreksi (prefill harga terbaru)
  const catalog = await listCatalog({ stage: "SORTED", onlyActive: true });
  const editorCategories = catalog.map((c) => ({
    id: c.id,
    name: c.name,
    buyPricePerKg: c.buyPricePerKg,
  }));

  const canCorrect = !deposit.deletedAt && !deposit.reversedOfId;

  return (
    <div className="space-y-4">
      <PageHeader
        title={`Struk ${deposit.trxNo}`}
        description={`${formatDateTimeWIB(deposit.trxDate)} · ${profile?.user.name ?? deposit.nasabahId}`}
        action={
          <div className="flex gap-2">
            <Link href="/admin/setoran">
              <SecondaryButton>← Daftar Setoran</SecondaryButton>
            </Link>
            <Link href={`/admin/setoran/${deposit.id}/struk`}>
              <SecondaryButton>🖨 Cetak Struk</SecondaryButton>
            </Link>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2">
        {deposit.deletedAt ? <Badge tone="red">Dibatalkan (doreksi)</Badge>
          : deposit.reversedOfId ? <Badge tone="blue">Transaksi koreksi</Badge>
          : <Badge tone="green">Aktif</Badge>}
      </div>

      <Card>
        <h2 className="mb-2 text-sm font-semibold">Item</h2>
        <Table>
          <thead>
            <tr>
              <Th>Kategori</Th><Th>Berat</Th><Th>Harga/kg</Th><Th>Potongan</Th><Th>Catatan</Th><Th>Subtotal</Th>
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id}>
                <Td className="font-medium">{catMap.get(i.categoryId) ?? "?"}</Td>
                <Td>{formatKg(Number(i.weightKg))}</Td>
                <Td>{formatIDR(Number(i.unitPrice))}</Td>
                <Td>{Number(i.discountPct) > 0 ? `${Number(i.discountPct)}%` : "—"}</Td>
                <Td className="text-neutral-500">{i.conditionNote ?? "—"}</Td>
                <Td>{formatIDR(Number(i.subtotal))}</Td>
              </tr>
            ))}
            {items.length === 0 ? <EmptyRow colSpan={6} text="Tidak ada item." /> : null}
          </tbody>
          <tfoot>
            <tr className="bg-neutral-50 font-semibold">
              <Td>Total</Td>
              <Td>{formatKg(Number(deposit.totalWeightKg))}</Td>
              <Td colSpan={3} className="text-neutral-500">{deposit.note ? `Catatan: ${deposit.note}` : ""}</Td>
              <Td>{formatIDR(Number(deposit.totalAmount))}</Td>
            </tr>
          </tfoot>
        </Table>
      </Card>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card>
          <h2 className="mb-2 text-sm font-semibold">Nasabah & Saldo</h2>
          <p className="text-sm">
            {profile?.user.name ?? "—"} · {deposit.nasabahId === profile?.userId ? profile.accountNo : ""}
          </p>
          <p className="mt-1 text-sm text-neutral-500">
            Saldo saat ini: <strong>{formatIDR(Number(profile?.balance ?? 0))}</strong>
          </p>
          {ledger ? (
            <p className="mt-1 text-xs text-neutral-400">
              Jurnal CREDIT {formatIDR(Number(ledger.amount))} → saldo setelahnya {formatIDR(Number(ledger.balanceAfter))}
            </p>
          ) : null}
          {deposit.reversalReason ? (
            <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
              Dikoreksi dari struk sebelumnya. Alasan: {deposit.reversalReason}
            </p>
          ) : null}
        </Card>

        {canCorrect ? (
          <Card>
            <h2 className="mb-1 text-sm font-semibold">
              <TermHint term="reversal">Koreksi (Reversal)</TermHint>
            </h2>
            <p className="mb-3 text-xs text-neutral-500">
              Saldo lama dibalik (jurnal REVERSAL), lalu struk baru untuk item yang benar. Transaksi lama tidak dihapus.
            </p>
            <KoreksiForm
              transactionId={deposit.id}
              categories={editorCategories}
              defaultRows={items.map((i) => ({
                categoryId: i.categoryId,
                weightKg: String(Number(i.weightKg)),
                discountPct: String(Number(i.discountPct)),
                conditionNote: i.conditionNote ?? "",
              }))}
            />
          </Card>
        ) : null}
      </div>
    </div>
  );
}