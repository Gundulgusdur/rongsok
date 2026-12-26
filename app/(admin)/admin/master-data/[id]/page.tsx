import Link from "next/link";
import { notFound } from "next/navigation";
import { isUuid } from "@/lib/uuid";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { listPriceHistory } from "@/lib/services/pricing";
import { formatIDR, formatDateTimeWIB } from "@/lib/format";
import { PageHeader, Card, Badge, Table, Th, Td, EmptyRow, SecondaryButton } from "@/components/ui";
import { PriceForm } from "./price-form";

export const metadata = { title: "Kelola Kategori" };

export default async function CategoryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("master-data");
  const { id } = await params;
  if (!isUuid(id)) notFound(); // slug non-uuid → 404, bukan error uuid

  const category = await db.orm.public.PlasticCategory.where({ id }).first();
  if (!category) notFound();

  const history = await listPriceHistory(id);
  const latest = history[0] ?? null;
  const stageTone = category.stage === "SORTED" ? "green" : category.stage === "FLAKES" ? "blue" : "amber";

  return (
    <div className="space-y-4">
      <PageHeader
        title={category.name}
        description="Detail kategori, harga aktif, dan riwayat harga."
        action={
          <div className="flex gap-2">
            <Link href="/admin/master-data">
              <SecondaryButton>← Master Data</SecondaryButton>
            </Link>
            <Link href={`/admin/master-data/${category.id}/edit`}>
              <SecondaryButton>Edit Kategori</SecondaryButton>
            </Link>
          </div>
        }
      />

      <Card>
        <div className="flex flex-wrap gap-4 text-sm">
          <div><span className="text-neutral-400">Jenis:</span> <span className="font-medium">{category.polymerCode}</span></div>
          <div><span className="text-neutral-400">Warna:</span> <span className="font-medium">{category.color ?? "—"}</span></div>
          <div><span className="text-neutral-400">Tahap:</span> <Badge tone={stageTone}>{category.stage}</Badge></div>
          <div><span className="text-neutral-400">Status:</span> {category.isActive ? <Badge tone="green">Aktif</Badge> : <Badge>Inaktif</Badge>}</div>
          <div><span className="text-neutral-400">Urutan:</span> {category.sortOrder}</div>
        </div>
        {category.description ? (
          <p className="mt-2 text-sm text-neutral-500">{category.description}</p>
        ) : null}
        <div className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm">
          <span className="text-emerald-700">
            Harga aktif: beli <strong>{latest ? formatIDR(Number(latest.buyPricePerKg)) : "—"}</strong> ·
            jual <strong>{latest ? formatIDR(Number(latest.sellPricePerKg)) : "—"}</strong> per kg
          </span>
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 text-sm font-semibold">Tambah Harga Baru (berlaku mulai tanggal tertentu)</h2>
        <PriceForm
          categoryId={category.id}
          currentBuy={latest?.buyPricePerKg}
          currentSell={latest?.sellPricePerKg}
        />
      </Card>

      <div>
        <h2 className="mb-2 text-sm font-semibold">Riwayat Harga ({history.length})</h2>
        <Table>
          <thead>
            <tr>
              <Th>Berlaku Mulai</Th>
              <Th>Harga Beli/kg</Th>
              <Th>Harga Jual/kg</Th>
              <Th>Catatan</Th>
            </tr>
          </thead>
          <tbody>
            {history.map((p) => (
              <tr key={p.id}>
                <Td>{formatDateTimeWIB(p.effectiveFrom)}</Td>
                <Td>{formatIDR(Number(p.buyPricePerKg))}</Td>
                <Td>{formatIDR(Number(p.sellPricePerKg))}</Td>
                <Td className="text-neutral-500">{p.note ?? "—"}</Td>
              </tr>
            ))}
            {history.length === 0 ? <EmptyRow colSpan={4} text="Belum ada harga." /> : null}
          </tbody>
        </Table>
      </div>
    </div>
  );
}