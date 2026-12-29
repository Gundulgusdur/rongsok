import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { and, or } from "@prisma/orm-postgres/orm-client";
import { roleNamesByArea } from "@/lib/roles";
import { formatIDR, formatDateWIB } from "@/lib/format";
import { PageHeader, Badge, Table, Th, Td, EmptyRow, SecondaryButton } from "@/components/ui";

export const metadata = { title: "Nasabah" };

export default async function NasabahListPage({
  params,
  searchParams,
}: {
  params: Promise<Record<string, string>>;
  searchParams: Promise<{ q?: string }>;
}) {
  await requireAdmin("nasabah");
  const { q } = await searchParams;
  void params;

  const query = q?.trim();
  const portalRoleNames = await roleNamesByArea("PORTAL");
  const users = await db.orm.public.User
    .where((u) =>
      and(
        u.role.in(portalRoleNames),
        u.deletedAt.isNull(),
        ...(query
          ? [or(u.name.ilike(`%${query}%`), u.phone.ilike(`%${query}%`))]
          : []),
      ),
    )
    .include("profile")
    .orderBy((u) => u.name.asc())
    .all();

  return (
    <div>
      <PageHeader
        title="Manajemen Nasabah"
        description="Penabung sampah terdaftar: saldo, transaksi, dan status akun."
        action={
          <Link href="/admin/nasabah/new">
            <SecondaryButton>+ Daftar Nasabah</SecondaryButton>
          </Link>
        }
      />

      <form className="mb-3 flex max-w-sm gap-2">
        <input
          name="q"
          defaultValue={query ?? ""}
          placeholder="Cari nama / nomor WAâ€¦"
          className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
        />
        <SecondaryButton type="submit">Cari</SecondaryButton>
      </form>

      <Table>
        <thead>
          <tr>
            <Th>Nama</Th>
            <Th>No. WA</Th>
            <Th>No. Rekening</Th>
            <Th>Saldo</Th>
            <Th>Status</Th>
            <Th>Bergabung</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <Td className="font-medium">{u.name}</Td>
              <Td>{u.phone}</Td>
              <Td>{u.profile?.accountNo ?? "â€”"}</Td>
              <Td>{u.profile ? formatIDR(Number(u.profile.balance)) : "â€”"}</Td>
              <Td>
                {u.status === "ACTIVE" ? <Badge tone="green">Aktif</Badge> : <Badge tone="amber">{u.status}</Badge>}
              </Td>
              <Td>{formatDateWIB(u.createdAt)}</Td>
              <Td>
                <Link href={`/admin/nasabah/${u.id}`} className="text-xs font-medium text-blue-700 hover:underline">
                  Detail â†’
                </Link>
              </Td>
            </tr>
          ))}
          {users.length === 0 ? <EmptyRow colSpan={7} text="Tidak ada nasabah." /> : null}
        </tbody>
      </Table>
    </div>
  );
}

