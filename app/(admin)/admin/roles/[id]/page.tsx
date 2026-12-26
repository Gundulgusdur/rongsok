import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/dal";
import { db } from "@/prisma/db";
import { isUuid } from "@/lib/uuid";
import { countUsersByRole } from "@/lib/roles";
import { MENUS } from "@/lib/menu";
import { PageHeader, Card, Badge } from "@/components/ui";
import { RoleForm } from "../role-form";
import { RoleDeleteZone } from "../danger-delete";

export const metadata = { title: "Edit Role" };

export default async function EditRolePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin("roles");
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const role = await db.orm.public.Role.where({ id }).first();
  if (!role || role.deletedAt) notFound();

  const counts = await countUsersByRole([role.name]);
  const userCount = counts.get(role.name) ?? 0;
  const permLabels = role.permissions
    .map((k) => MENUS.find((m) => m.key === k))
    .filter(Boolean)
    .map((m) => m!.label);

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Role: ${role.name}`}
        description={`${role.label} · dipakai ${userCount} akun${role.isSystem ? " · role sistem" : ""}`}
      />

      <Card>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Badge tone={role.area === "ADMIN" ? "blue" : "green"}>
            {role.area === "ADMIN" ? "Panel Admin" : "Portal"}
          </Badge>
          {role.isSystem ? <Badge tone="neutral">sistem</Badge> : null}
        </div>
        <p className="mb-2 text-xs font-medium text-neutral-600">Menu yang boleh diakses</p>
        <div className="flex flex-wrap gap-1.5">
          {permLabels.map((l) => (
            <span
              key={l}
              className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs text-neutral-600"
            >
              {l}
            </span>
          ))}
          {permLabels.length === 0 ? (
            <span className="text-xs text-neutral-400">Belum ada menu.</span>
          ) : null}
        </div>
      </Card>

      <Card>
        <h2 className="mb-3 text-sm font-semibold">Edit Role</h2>
        <RoleForm
          role={{
            id: role.id,
            name: role.name,
            label: role.label,
            area: role.area as "ADMIN" | "PORTAL",
            permissions: role.permissions,
            isSystem: role.isSystem,
          }}
        />
      </Card>

      {!role.isSystem ? (
        <Card>
          <h2 className="mb-3 text-sm font-semibold text-red-700">Zona Berbahaya</h2>
          <RoleDeleteZone id={role.id} label={role.name} />
        </Card>
      ) : null}
    </div>
  );
}
