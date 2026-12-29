import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { formatKg } from "@/lib/format";
import { PageHeader, Badge, Table, Th, Td, EmptyRow, SecondaryButton } from "@/components/ui";

export const metadata = { title: "Master Offtaker" };

export default async function OfftakerListPage() {
  await requireAdmin("penjualan");

  const offtakers = await db.orm.public.Offtaker
    .orderBy((o) => o.name.asc())
    .all();

  return (
    <div>
      <PageHeader
        title="Master Offtaker"
        description="Mitra pembeli 100% hasil produksi: kriteria QC, zona gratis jemput, kapasitas armada."
        action={
          <Link href="/admin/penjualan/offtaker/new">
            <SecondaryButton>+ Tambah Offtaker</SecondaryButton>
          </Link>
        }
      />

      <Table>
        <thead>
          <tr>
            <Th>Nama</Th><Th>Kontak</Th><Th>Zona Gratis</Th><Th>Kapasitas Armada</Th><Th>Kriteria QC</Th><Th>Status</Th><Th />
          </tr>
        </thead>
        <tbody>
          {offtakers.map((o) => (
            <tr key={o.id}>
              <Td className="font-medium">{o.name}</Td>
              <Td>{o.contactPhone ?? "â€”"}</Td>
              <Td>{o.freePickupZones.length ? o.freePickupZones.join(", ") : "â€”"}</Td>
              <Td>{o.truckCapacityKg ? formatKg(Number(o.truckCapacityKg)) : "â€”"}</Td>
              <Td className="max-w-[260px] text-xs text-neutral-500">{o.qcSpecs ?? "â€”"}</Td>
              <Td>{o.isActive ? <Badge tone="green">Aktif</Badge> : <Badge>Inaktif</Badge>}</Td>
              <Td>
                <Link href={`/admin/penjualan/offtaker/${o.id}/edit`} className="text-xs font-medium text-blue-700 hover:underline">
                  Edit â†’
                </Link>
              </Td>
            </tr>
          ))}
          {offtakers.length === 0 ? <EmptyRow colSpan={7} text="Belum ada offtaker." /> : null}
        </tbody>
      </Table>
    </div>
  );
}

