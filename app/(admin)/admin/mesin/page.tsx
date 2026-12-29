import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { formatIDR, formatDateWIB, dateKeyWIB } from "@/lib/format";
import { PageHeader, Badge, Table, Th, Td, EmptyRow, SecondaryButton } from "@/components/ui";
import { MaintenanceLogForm, ChecklistItemForm } from "./mesin-forms";
import { deactivateMachineAction } from "./actions";

export const metadata = { title: "Mesin" };

const TYPE_LABEL: Record<string, string> = {
  PREVENTIVE: "Preventif",
  REPAIR: "Perbaikan",
  SHARPENING: "Asah/Ganti Pisau",
  SPAREPART: "Sparepart",
};

export default async function MesinPage() {
  await requireAdmin("mesin");

  const [machines, logs, checklist] = await Promise.all([
    db.orm.public.Machine
      .where((m) => m.deletedAt.isNull())
      .orderBy((m) => m.modelName.asc())
      .all(),
    db.orm.public.MaintenanceLog
      .orderBy((l) => l.logDate.desc())
      .limit(50)
      .all(),
    db.orm.public.OnboardingChecklistItem
      .orderBy((c) => c.sortKey.asc())
      .all(),
  ]);

  const machineMap = new Map(machines.map((m) => [m.id, m.modelName]));
  const todayKey = dateKeyWIB(new Date());

  return (
    <div className="space-y-6">
      <PageHeader
        title="Aset Mesin & Perawatan"
        description="Registrasi mesin, log servis/garansi, dan checklist onboarding 60 hari."
        action={
          <Link href="/admin/mesin/new">
            <SecondaryButton>+ Tambah Mesin</SecondaryButton>
          </Link>
        }
      />

      {/* ---- Mesin ---- */}
      <section>
        <h2 className="mb-2 text-sm font-semibold">Daftar Mesin ({machines.length})</h2>
        <Table>
          <thead>
            <tr>
              <Th>Mesin</Th><Th>No. Seri</Th><Th>Kapasitas (kg/8 jam)</Th><Th>Penggerak</Th>
              <Th>Investasi</Th><Th>Garansi</Th><Th />
            </tr>
          </thead>
          <tbody>
            {machines.map((m) => (
              <tr key={m.id}>
                <Td className="font-medium">{m.modelName}</Td>
                <Td>{m.serialNo ?? "—"}</Td>
                <Td>{m.capacityMinKg}–{m.capacityMaxKg}</Td>
                <Td className="text-xs text-neutral-500">{m.powerType ?? "—"}</Td>
                <Td>
                  {m.purchaseValue ? formatIDR(Number(m.purchaseValue)) : "—"}
                  {m.dpAmount ? <span className="block text-[10px] text-neutral-400">DP {formatIDR(Number(m.dpAmount))}</span> : null}
                </Td>
                <Td>
                  {m.warrantyStatus ? (
                    <span className="text-xs">
                      <Badge tone="blue">{m.warrantyStatus}</Badge>
                      {m.warrantyUntil ? <span className="block text-[10px] text-neutral-400">s/d {formatDateWIB(m.warrantyUntil)}</span> : null}
                    </span>
                  ) : (
                    <span className="text-neutral-400">—</span>
                  )}
                </Td>
                <Td className="whitespace-nowrap">
                  <Link href={`/admin/mesin/${m.id}/edit`} className="mr-2 text-xs font-medium text-blue-700 hover:underline">
                    Edit
                  </Link>
                  <form action={deactivateMachineAction} className="inline">
                    <input type="hidden" name="id" value={m.id} />
                    <button type="submit" className="text-xs font-medium text-red-600 hover:underline">
                      Nonaktifkan
                    </button>
                  </form>
                </Td>
              </tr>
            ))}
            {machines.length === 0 ? <EmptyRow colSpan={7} text="Belum ada mesin." /> : null}
          </tbody>
        </Table>
        <p className="mt-1 text-[11px] text-neutral-400">
          Indikator kepatuhan garansi (FR-G3): tanpa modifikasi mesin/alur kerja & penjualan eksklusif ke mitra offtaker.
        </p>
      </section>

      {/* ---- Log perawatan ---- */}
      <section className="grid gap-3 lg:grid-cols-2">
        <div>
          <h2 className="mb-2 text-sm font-semibold">Log Perawatan (50 terakhir)</h2>
          <Table>
            <thead>
              <tr><Th>Tanggal</Th><Th>Mesin</Th><Th>Jenis</Th><Th>Deskripsi</Th><Th>Biaya</Th></tr>
            </thead>
            <tbody>
              {logs.map((l) => (
                <tr key={l.id}>
                  <Td className="whitespace-nowrap">{formatDateWIB(l.logDate)}</Td>
                  <Td>{machineMap.get(l.machineId) ?? "—"}</Td>
                  <Td><Badge tone="neutral">{TYPE_LABEL[l.type] ?? l.type}</Badge></Td>
                  <Td className="max-w-[220px] text-xs">
                    {l.description}
                    {l.sparepartUsed ? <span className="block text-[10px] text-neutral-400">sparepart: {l.sparepartUsed}</span> : null}
                    {l.vendorTicket ? <span className="block text-[10px] text-neutral-400">tiket: {l.vendorTicket}</span> : null}
                  </Td>
                  <Td>{l.cost ? formatIDR(Number(l.cost)) : "—"}</Td>
                </tr>
              ))}
              {logs.length === 0 ? <EmptyRow colSpan={5} text="Belum ada log." /> : null}
            </tbody>
          </Table>
        </div>
        <MaintenanceLogForm machines={machines.map((m) => ({ id: m.id, modelName: m.modelName }))} />
      </section>

      {/* ---- Checklist onboarding ---- */}
      <section>
        <h2 className="mb-1 text-sm font-semibold">Checklist Onboarding — Masa Persiapan 60 Hari (FR-G2)</h2>
        <p className="mb-2 text-xs text-neutral-500">
          Set tenggat tiap tahap supaya jadwal (termasuk pelatihan 6 hari bersama trainer) tidak bergeser.
          Item lewat tenggat & belum selesai ditandai merah.
        </p>
        <div className="space-y-2">
          {checklist.map((c, i) => (
            <div key={c.id} className="flex flex-wrap items-center gap-2">
              <span className="w-6 shrink-0 text-right font-mono text-xs text-neutral-400">{i + 1}.</span>
              <span className={`w-56 shrink-0 text-sm ${c.isDone ? "text-neutral-400 line-through" : ""}`}>{c.label}</span>
              <div className="min-w-0 flex-1 basis-full sm:min-w-[320px] sm:basis-auto">
                <ChecklistItemForm
                  id={c.id}
                  dueDate={c.dueDate ? dateKeyWIB(c.dueDate) : undefined}
                  isDone={c.isDone}
                  notes={c.notes}
                  overdue={Boolean(c.dueDate && dateKeyWIB(c.dueDate) < todayKey)}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

