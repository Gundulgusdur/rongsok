import Link from "next/link";
import { requireAdmin } from "@/lib/dal";
import { listRoles, countUsersByRole } from "@/lib/roles";
import { PageHeader, Badge, Table, Th, Td, EmptyRow, SecondaryButton } from "@/components/ui";
import { TermHint } from "@/components/TermHint";

export const metadata = { title: "Role & Akses" };

export default async function RolesListPage() {
  await requireAdmin("roles");
  const roles = await listRoles();
  const counts = await countUsersByRole(roles.map((r) => r.name));

  return (
    <div>
      <PageHeader
        title="Role & Akses"
        description={
          <>
            Role dinamis: buat role baru, atur area &amp;{" "}
            <TermHint term="roleIzin">menu yang boleh diakses</TermHint>, lalu terapkan ke akun.
          </>
        }
        action={
          <Link href="/admin/roles/new">
            <SecondaryButton>+ Buat Role</SecondaryButton>
          </Link>
        }
      />

      <Table>
        <thead>
          <tr>
            <Th>Nama</Th>
            <Th>Label</Th>
            <Th>Area</Th>
            <Th>Menu Diakses</Th>
            <Th>Dipakai Akun</Th>
            <Th />
          </tr>
        </thead>
        <tbody>
          {roles.map((r) => (
            <tr key={r.id}>
              <Td className="font-medium">
                {r.name}
                {r.isSystem ? (
                  <span className="ml-1.5 rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] text-neutral-500">
                    sistem
                  </span>
                ) : null}
              </Td>
              <Td>{r.label}</Td>
              <Td>
                <Badge tone={r.area === "ADMIN" ? "blue" : "green"}>
                  {r.area === "ADMIN" ? "Panel Admin" : "Portal"}
                </Badge>
              </Td>
              <Td className="text-xs text-neutral-500">{r.permissions.length} menu</Td>
              <Td>{counts.get(r.name) ?? 0} akun</Td>
              <Td>
                <Link
                  href={`/admin/roles/${r.id}`}
                  className="text-xs font-medium text-blue-700 hover:underline"
                >
                  Edit â†’
                </Link>
              </Td>
            </tr>
          ))}
          {roles.length === 0 ? <EmptyRow colSpan={6} text="Belum ada role." /> : null}
        </tbody>
      </Table>
    </div>
  );
}

