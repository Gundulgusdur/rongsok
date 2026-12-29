import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { and, or } from "@prisma/orm-postgres/orm-client";
import { formatDateWIB } from "@/lib/format";
import { listRoles } from "@/lib/roles";
import { PageHeader, Badge, Table, Th, Td, EmptyRow, SecondaryButton } from "@/components/ui";
import { TermHint } from "@/components/TermHint";

export const metadata = { title: "Akun & Role" };

export default async function AkunListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; role?: string }>;
}) {
  await requireAdmin("akun");
  const sp = await searchParams;
  const query = sp.q?.trim();
  const roles = await listRoles();
  const roleFilter = roles.some((r) => r.name === sp.role) ? sp.role! : null;
  const roleLabel = new Map(roles.map((r) => [r.name, r.label]));
  const roleArea = new Map(roles.map((r) => [r.name, r.area]));

  const users = await db.orm.public.User
    .where((u) =>
      and(
        u.deletedAt.isNull(),
        ...(roleFilter ? [u.role.eq(roleFilter)] : []),
        ...(query
          ? [
              or(
                u.name.ilike(`%${query}%`),
                u.phone.ilike(`%${query}%`),
                u.email.ilike(`%${query}%`),
              ),
            ]
          : []),
      ),
    )
    .include("branch")
    .orderBy((u) => u.createdAt.desc())
    .all();

  return (
    <div>
      <PageHeader
        title="Akun & Role"
        description={
          <>
            Buat, edit, nonaktifkan akun, dan terapkan role dinamis ke tiap akun. Nonaktif ={" "}
            <TermHint term="softDelete">soft delete</TermHint>, riwayat tetap aman.
          </>
        }
        action={
          <Link href="/admin/akun/new">
            <SecondaryButton>+ Buat Akun</SecondaryButton>
          </Link>
        }
      />

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <form className="flex max-w-sm gap-2">
          <input
            name="q"
            defaultValue={query ?? ""}
            placeholder="Cari nama / WA / email…"
            className="w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
          />
          {roleFilter ? <input type="hidden" name="role" value={roleFilter} /> : null}
          <SecondaryButton type="submit">Cari</SecondaryButton>
        </form>
        <div className="flex flex-wrap gap-1.5">
          <Link
            href={query ? `/admin/akun?q=${encodeURIComponent(query)}` : "/admin/akun"}
            className={`rounded-xl border-2 px-3 py-1.5 text-xs font-bold transition ${
              !roleFilter
                ? "border-ink bg-emerald-300 text-ink shadow-sm"
                : "border-ink bg-surface text-ink hover:bg-neutral-100"
            }`}
          >
            Semua
          </Link>
          {roles.map((r) => {
            const active = roleFilter === r.name;
            const href = `/admin/akun?role=${r.name}${query ? `&q=${encodeURIComponent(query)}` : ""}`;
            return (
              <Link
                key={r.name}
                href={href}
                className={`rounded-xl border-2 px-3 py-1.5 text-xs font-bold transition ${
                  active
                    ? "border-ink bg-emerald-300 text-ink shadow-sm"
                    : "border-ink bg-surface text-ink hover:bg-neutral-100"
                }`}
              >
                {r.label}
              </Link>
            );
          })}
        </div>
      </div>

      <Table>
        <thead>
          <tr>
            <Th>Nama</Th>
            <Th>No. WA</Th>
            <Th>Email</Th>
            <Th>Role</Th>
            <Th>Status</Th>
            <Th>Cabang</Th>
            <Th>Dibuat</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <Td className="font-medium">{u.name}</Td>
              <Td>{u.phone}</Td>
              <Td>{u.email ?? "—"}</Td>
              <Td>
                <Badge tone={roleArea.get(u.role) === "ADMIN" ? "blue" : "green"}>
                  {roleLabel.get(u.role) ?? u.role}
                </Badge>
              </Td>
              <Td>
                {u.status === "ACTIVE" ? (
                  <Badge tone="green">Aktif</Badge>
                ) : u.status === "PENDING" ? (
                  <Badge tone="amber">Menunggu</Badge>
                ) : (
                  <Badge tone="red">Nonaktif</Badge>
                )}
              </Td>
              <Td>{u.branch?.name ?? "—"}</Td>
              <Td>{formatDateWIB(u.createdAt)}</Td>
              <Td>
                <Link
                  href={`/admin/akun/${u.id}`}
                  className="text-xs font-medium text-emerald-700 hover:underline"
                >
                  Detail →
                </Link>
              </Td>
            </tr>
          ))}
          {users.length === 0 ? <EmptyRow colSpan={8} text="Tidak ada akun." /> : null}
        </tbody>
      </Table>
    </div>
  );
}
