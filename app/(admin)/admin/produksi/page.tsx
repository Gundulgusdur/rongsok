import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { getMachineCapacityReport } from "@/lib/services/production";
import { formatKg, formatDateTimeWIB } from "@/lib/format";
import { PageHeader, Card, Badge, Table, Th, Td, EmptyRow, SecondaryButton } from "@/components/ui";

export const metadata = { title: "Produksi" };

export default async function ProduksiPage() {
  await requireAdmin("produksi");

  const [batches, machines, capacity] = await Promise.all([
    db.orm.public.ProductionBatch
      .orderBy((b) => b.startedAt.desc())
      .limit(20)
      .all(),
    db.orm.public.Machine.all(),
    getMachineCapacityReport(),
  ]);

  const catIds = [...new Set(batches.map((b) => b.sourceCategoryId))];
  const cats = catIds.length
    ? await db.orm.public.PlasticCategory.where((c) => c.id.in(catIds)).all()
    : [];
  const catMap = new Map(cats.map((c) => [c.id, c.name]));
  const machineMap = new Map(machines.map((m) => [m.id, m.modelName]));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Operasional Produksi"
        description="Batch pencacahan & pencucian â€” rendemen, residu, dan konsumsi bahan per batch."
        action={
          <Link href="/admin/produksi/baru">
            <SecondaryButton>+ Batch Baru</SecondaryButton>
          </Link>
        }
      />

      <section>
        <h2 className="mb-2 text-sm font-semibold">Monitor Kapasitas Mesin (hari ini)</h2>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {capacity.map((c) => (
            <Card key={c.machineId} className={c.status === "BELOW_RANGE" ? "!border-amber-300 !bg-amber-50" : ""}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-medium">{c.modelName}</p>
                <Badge tone={c.status === "OK" ? "green" : c.status === "BELOW_RANGE" ? "amber" : "neutral"}>
                  {c.status === "OK" ? "Normal" : c.status === "BELOW_RANGE" ? "Di bawah rentang" : "Idle"}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-neutral-500">
                Output hari ini: <strong>{formatKg(c.todayOutputKg)}</strong> dari {c.batchCount} batch
              </p>
              <p className="text-[11px] text-neutral-400">
                Rentang kapasitas: {c.capacityMinKg}â€“{c.capacityMaxKg} kg/8 jam
              </p>
            </Card>
          ))}
        </div>
        {capacity.length === 0 ? (
          <Card><p className="text-sm text-neutral-400">Belum ada mesin terdaftar (seed).</p></Card>
        ) : null}
      </section>

      <section>
        <h2 className="mb-2 text-sm font-semibold">Batch Terakhir (20)</h2>
        <Table>
          <thead>
            <tr>
              <Th>No. Batch</Th><Th>Mulai</Th><Th>Mesin</Th><Th>Sumber</Th><Th>Operator</Th>
              <Th>Masuk</Th><Th>Output</Th><Th>Rendemen</Th><Th>Status</Th><Th />
            </tr>
          </thead>
          <tbody>
            {batches.map((b) => (
              <tr key={b.id}>
                <Td className="font-medium">{b.batchNo}</Td>
                <Td>{formatDateTimeWIB(b.startedAt)}</Td>
                <Td>{b.machineId ? machineMap.get(b.machineId) ?? "â€”" : "â€”"}</Td>
                <Td>{catMap.get(b.sourceCategoryId) ?? "â€”"}</Td>
                <Td>{b.operatorName}{b.shift ? <span className="text-[10px] text-neutral-400"> Â· {b.shift}</span> : null}</Td>
                <Td>{formatKg(Number(b.inputWeightKg))}</Td>
                <Td>{b.endedAt ? formatKg(Number(b.outputWeightKg)) : "â€”"}</Td>
                <Td>{b.endedAt ? `${Number(b.yieldPct).toFixed(2)}%` : "â€”"}</Td>
                <Td>
                  {b.endedAt ? <Badge tone="green">Selesai</Badge> : <Badge tone="amber">Berjalan</Badge>}
                </Td>
                <Td>
                  <Link href={`/admin/produksi/${b.id}`} className="text-xs font-medium text-blue-700 hover:underline">
                    Detail â†’
                  </Link>
                </Td>
              </tr>
            ))}
            {batches.length === 0 ? <EmptyRow colSpan={10} text="Belum ada batch." /> : null}
          </tbody>
        </Table>
      </section>
    </div>
  );
}

