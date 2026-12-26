import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { and, or } from "@prisma/orm-postgres/orm-client";
import { formatDateWIB } from "@/lib/format";
import { PageHeader, Badge, Table, Th, Td, EmptyRow, SecondaryButton } from "@/components/ui";

export const metadata = { title: "Akun & Role" };

const ROLE_TONE: Record<string, "blue" | "green"> = { ADMIN: "blue", NASABAH: "green" };

export default async function AkunListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; role?: string }>;
}) {
  await requireAdmin();
  const sp = await searchParams;
  const query = sp.q?.trim();
  const roleFilter = sp.role === "ADMIN" || sp.role === "NASABAH" ? sp.role : null;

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

  const tabs = [
    { key: "", label: "Semua" },
    { key: "ADMIN", label: "Admin" },
    { key: "NASABAH", label: "Nasabah" },
  ];

  return (
    <div>
      <PageHeader
        title="Akun & Role"
        description="Buat, edit, nonaktifkan akun Admin & Nasabah, serta reset kata sandi."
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
          {tabs.map((t) => {
            const active = (roleFilter ?? "") === t.key;
            const href = t.key ? `/admin/akun?role=${t.key}` : "/admin/akun";
            return (
              <Link
                key={t.key}
                href={query ? `${href}${t.key ? "&" : "?"}q=${encodeURIComponent(query)}` : href}
                className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                  active ? "bg-emerald-600 text-white" : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
                }`}
              >
                {t.label}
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
                <Badge tone={ROLE_TONE[u.role] ?? "neutral"}>{u.role}</Badge>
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
