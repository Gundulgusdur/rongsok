import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { formatIDR, formatDateWIB } from "@/lib/format";
import { PageHeader, Table, Th, Td, EmptyRow, SecondaryButton } from "@/components/ui";
import { ExpenseForm } from "./expense-form";
import Link from "next/link";

export const metadata = { title: "Pengeluaran" };

const TYPE_LABEL: Record<string, string> = {
  CONSUMABLE: "Consumable",
  ENERGY: "Energi",
  LABOR: "Tenaga Kerja",
  FREIGHT: "Ekspedisi",
  SPAREPART: "Sparepart",
  OTHER: "Lain-lain",
};

export default async function PengeluaranPage() {
  await requireAdmin("keuangan");

  const expenses = await db.orm.public.CashExpense
    .orderBy((e) => e.date.desc())
    .limit(100)
    .all();

  const total = expenses.reduce((s, e) => s + Number(e.amount), 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Pengeluaran Operasional"
        description="100 terakhir. Consumables/energi dari batch produksi tercatat otomatis."
        action={
          <Link href="/admin/keuangan">
            <SecondaryButton>â† Keuangan</SecondaryButton>
          </Link>
        }
      />

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="max-w-xl">
          <ExpenseForm />
        </div>
        <section>
          <h2 className="mb-2 text-sm font-semibold">
            Daftar (total {formatIDR(total)})
          </h2>
          <Table>
            <thead>
              <tr><Th>Tanggal</Th><Th>Jenis</Th><Th>Nominal</Th><Th>Catatan</Th></tr>
            </thead>
            <tbody>
              {expenses.map((e) => (
                <tr key={e.id}>
                  <Td>{formatDateWIB(e.date)}</Td>
                  <Td>{TYPE_LABEL[e.expenseType] ?? e.expenseType}</Td>
                  <Td>{formatIDR(Number(e.amount))}</Td>
                  <Td className="max-w-[260px] text-xs text-neutral-500">{e.notes ?? "â€”"}</Td>
                </tr>
              ))}
              {expenses.length === 0 ? <EmptyRow colSpan={4} text="Belum ada pengeluaran." /> : null}
            </tbody>
          </Table>
        </section>
      </div>
    </div>
  );
}

