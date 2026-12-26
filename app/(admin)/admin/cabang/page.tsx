import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { PageHeader, Table, Th, Td, EmptyRow, SecondaryButton } from "@/components/ui";
import { deactivateBranchAction } from "./actions";

export const metadata = { title: "Cabang" };

export default async function CabangPage() {
  await requireAdmin("cabang");

  const [branches, users] = await Promise.all([
    db.orm.public.Branch.orderBy((b) => b.code.asc()).all(),
    db.orm.public.User.all(),
  ]);

  const activeUsers = users.filter((u) => u.deletedAt === null);
  const countByBranch = (branchId: string | null) =>
    activeUsers.filter((u) => (branchId === null ? u.branchId === null : u.branchId === branchId)).length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Cabang / Unit Bank Sampah"
        description="Multi-cabang: transaksi (setoran, batch, pengiriman) mencatat cabang admin pembukunya."
        action={
          <Link href="/admin/cabang/new">
            <SecondaryButton>+ Tambah Cabang</SecondaryButton>
          </Link>
        }
      />

      <Table>
        <thead>
          <tr><Th>Kode</Th><Th>Nama</Th><Th>Alamat</Th><Th>User Terdaftar</Th><Th>Status</Th><Th /></tr>
        </thead>
        <tbody>
          {branches.map((b) => (
            <tr key={b.id}>
              <Td className="font-mono font-medium">{b.code}</Td>
              <Td>{b.name}</Td>
              <Td className="text-xs text-neutral-500">{b.address ?? "—"}</Td>
              <Td>{countByBranch(b.id)}</Td>
              <Td>{b.deletedAt ? <span className="text-xs text-neutral-400">Nonaktif</span> : <span className="text-xs text-emerald-700">Aktif</span>}</Td>
              <Td className="whitespace-nowrap">
                <Link href={`/admin/cabang/${b.id}/edit`} className="mr-2 text-xs font-medium text-emerald-700 hover:underline">
                  Edit
                </Link>
                {!b.deletedAt ? (
                  <form action={deactivateBranchAction} className="inline">
                    <input type="hidden" name="id" value={b.id} />
                    <button type="submit" className="text-xs font-medium text-red-600 hover:underline">Nonaktifkan</button>
                  </form>
                ) : null}
              </Td>
            </tr>
          ))}
          {branches.length === 0 ? <EmptyRow colSpan={6} text="Belum ada cabang." /> : null}
        </tbody>
      </Table>
    </div>
  );
}