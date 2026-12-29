import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { listCatalog } from "@/lib/services/pricing";
import { formatIDR } from "@/lib/format";
import { PageHeader, Card, Badge, Table, Th, Td, EmptyRow, SecondaryButton } from "@/components/ui";

export const metadata = { title: "Master Data" };

const STAGE_LABEL: Record<string, { label: string; tone: "neutral" | "green" | "amber" | "blue" }> = {
  RAW: { label: "RAW", tone: "amber" },
  SORTED: { label: "SORTED", tone: "green" },
  FLAKES: { label: "FLAKES", tone: "blue" },
};

export default async function MasterDataPage() {
  await requireAdmin("master-data");
  const catalog = await listCatalog();

  return (
    <div>
      <PageHeader
        title="Master Data Plastik & Harga"
        description="Hierarki jenis Ã— warna Ã— tahap, plus harga beli/jual per varian dengan tanggal berlaku."
        action={
          <Link href="/admin/master-data/new">
            <SecondaryButton>+ Tambah Kategori</SecondaryButton>
          </Link>
        }
      />

      {catalog.length === 0 ? (
        <Card>
          <p className="text-sm text-neutral-500">
            Belum ada kategori. Jalankan seed (<code>npm run db:seed</code>) atau tambah kategori baru.
          </p>
        </Card>
      ) : (
        <Table>
          <thead>
            <tr>
              <Th>Kategori</Th>
              <Th>Jenis</Th>
              <Th>Warna</Th>
              <Th>Tahap</Th>
              <Th>Harga Beli/kg</Th>
              <Th>Harga Jual/kg</Th>
              <Th>Status</Th>
              <Th />
            </tr>
          </thead>
          <tbody>
            {catalog.map((c) => {
              const stage = STAGE_LABEL[c.stage] ?? { label: c.stage, tone: "neutral" as const };
              return (
                <tr key={c.id}>
                  <Td className="font-medium">{c.name}</Td>
                  <Td>{c.polymerCode}</Td>
                  <Td>{c.color ?? "â€”"}</Td>
                  <Td><Badge tone={stage.tone}>{stage.label}</Badge></Td>
                  <Td>{c.buyPricePerKg ? formatIDR(Number(c.buyPricePerKg)) : <span className="text-neutral-400">belum ada</span>}</Td>
                  <Td>{c.sellPricePerKg ? formatIDR(Number(c.sellPricePerKg)) : "â€”"}</Td>
                  <Td>{c.isActive ? <Badge tone="green">Aktif</Badge> : <Badge>Inaktif</Badge>}</Td>
                  <Td>
                    <Link href={`/admin/master-data/${c.id}`} className="text-xs font-medium text-blue-700 hover:underline">
                      Kelola â†’
                    </Link>
                  </Td>
                </tr>
              );
            })}
            {catalog.length === 0 ? <EmptyRow colSpan={8} text="Kosong" /> : null}
          </tbody>
        </Table>
      )}
    </div>
  );
}

