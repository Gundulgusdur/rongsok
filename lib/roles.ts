import "server-only";
import { and } from "@prisma/orm-postgres/orm-client";
import { db } from "@/prisma/db";
import { recordAudit } from "@/lib/audit";
import { menusByArea, type MenuArea } from "@/lib/menu";

export type RoleArea = MenuArea;
export type RoleDto = {
  id: string;
  name: string;
  label: string;
  area: RoleArea;
  permissions: readonly string[];
  isSystem: boolean;
};

/** Semua role aktif (bukan soft-delete), urut nama. */
export async function listRoles(): Promise<RoleDto[]> {
  const roles = await db.orm.public.Role
    .where((r) => r.deletedAt.isNull())
    .orderBy((r) => r.name.asc())
    .all();
  return roles.map((r) => ({
    id: r.id,
    name: r.name,
    label: r.label,
    area: r.area as RoleArea,
    permissions: r.permissions,
    isSystem: r.isSystem,
  }));
}

export async function getRoleByName(name: string): Promise<RoleDto | null> {
  const r = await db.orm.public.Role
    .where((x) => and(x.name.eq(name), x.deletedAt.isNull()))
    .first();
  return r
    ? { id: r.id, name: r.name, label: r.label, area: r.area as RoleArea, permissions: r.permissions, isSystem: r.isSystem }
    : null;
}

/** Jumlah akun (belum dihapus) per nama role — untuk tampilan daftar role. */
export async function countUsersByRole(roleNames: string[]): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  for (const name of roleNames) map.set(name, 0);
  if (roleNames.length === 0) return map;
  const users = await db.orm.public.User
    .where((u) => and(u.role.in(roleNames), u.deletedAt.isNull()))
    .all();
  for (const u of users) map.set(u.role, (map.get(u.role) ?? 0) + 1);
  return map;
}

/** Nama-nama role pada area tertentu (untuk filter user: mis. semua role PORTAL). */
export async function roleNamesByArea(area: RoleArea): Promise<string[]> {
  const roles = await db.orm.public.Role
    .where((r) => and(r.area.eq(area), r.deletedAt.isNull()))
    .all();
  return roles.map((r) => r.name);
}

/** Buat role baru (CRUD dinamis). */
export async function createRole(params: {
  name: string;
  label: string;
  area: RoleArea;
  permissions: string[];
  adminId?: string;
}): Promise<RoleDto> {
  const name = params.name.trim().toUpperCase();
  const label = params.label.trim();
  if (!name) throw new Error("Nama role wajib diisi.");
  if (!label) throw new Error("Label wajib diisi.");
  if (!menusByArea(params.area).some((m) => params.permissions.includes(m.key))) {
    throw new Error("Pilih minimal satu menu untuk role ini.");
  }

  return db.transaction(async (tx) => {
    const dup = await tx.orm.public.Role
      .where((r) => and(r.name.eq(name), r.deletedAt.isNull()))
      .first();
    if (dup) throw new Error(`Nama role "${name}" sudah dipakai.`);

    const role = await tx.orm.public.Role.create({
      name,
      label,
      area: params.area,
      permissions: params.permissions,
      isSystem: false,
    });
    await recordAudit(
      {
        userId: params.adminId ?? null,
        action: "CREATE",
        tableName: "Role",
        recordId: role.id,
        newValue: { name, label, area: params.area, permissions: params.permissions },
      },
      tx,
    );
    return { id: role.id, name, label, area: params.area, permissions: params.permissions, isSystem: false };
  });
}

/**
 * Edit role. Ganti nama → akun yang memakai nama lama ikut diperbarui
 * (rename key sekali jalan, semua tetap konsisten).
 */
export async function updateRole(params: {
  id: string;
  name?: string;
  label?: string;
  area?: RoleArea;
  permissions?: string[];
  adminId?: string;
}): Promise<RoleDto> {
  const target = await db.orm.public.Role.where({ id: params.id }).first();
  if (!target || target.deletedAt) throw new Error("Role tidak ditemukan.");

  const nextName = params.name?.trim().toUpperCase();
  const nextLabel = params.label?.trim();
  const nextArea = params.area ?? (target.area as RoleArea);
  const nextPerms = params.permissions ?? target.permissions;

  if (nextLabel !== undefined && !nextLabel) throw new Error("Label tidak boleh kosong.");
  if (nextName !== undefined && !nextName) throw new Error("Nama role tidak boleh kosong.");
  if (nextName && nextName !== target.name && !menusByArea(nextArea).some((m) => nextPerms.includes(m.key))) {
    throw new Error("Pilih minimal satu menu untuk role ini.");
  }

  return db.transaction(async (tx) => {
    // Rename key: update akun-akun yang memakai nama lama.
    if (nextName && nextName !== target.name) {
      const dup = await tx.orm.public.Role
        .where((r) => and(r.name.eq(nextName), r.deletedAt.isNull()))
        .first();
      if (dup) throw new Error(`Nama role "${nextName}" sudah dipakai.`);
      await tx.orm.public.User
        .where((u) => u.role.eq(target.name))
        .updateAll({ role: nextName });
    }

    const data: {
      name?: string;
      label?: string;
      area?: RoleArea;
      permissions?: string[];
    } = {};
    if (nextName !== undefined && nextName !== target.name) data.name = nextName;
    if (nextLabel !== undefined) data.label = nextLabel;
    if (params.area !== undefined) data.area = nextArea;
    if (params.permissions !== undefined) data.permissions = [...nextPerms];

    await tx.orm.public.Role
      .where({ id: target.id })
      .updateFirst(data);
    await recordAudit(
      {
        userId: params.adminId ?? null,
        action: "UPDATE",
        tableName: "Role",
        recordId: target.id,
        oldValue: { name: target.name, label: target.label, area: target.area, permissions: target.permissions },
        newValue: { ...data },
      },
      tx,
    );
    return {
      id: target.id,
      name: data.name ?? target.name,
      label: data.label ?? target.label,
      area: (data.area ?? target.area) as RoleArea,
      permissions: data.permissions ?? target.permissions,
      isSystem: target.isSystem,
    };
  });
}

/** Soft delete role — digagal bila role bawaan atau masih dipakai akun. */
export async function deleteRole(params: { id: string; adminId?: string }): Promise<void> {
  const target = await db.orm.public.Role.where({ id: params.id }).first();
  if (!target || target.deletedAt) throw new Error("Role tidak ditemukan.");
  if (target.isSystem) throw new Error("Role bawaan (sistem) tidak bisa dihapus.");

  const users = await db.orm.public.User
    .where((u) => and(u.role.eq(target.name), u.deletedAt.isNull()))
    .aggregate((a) => ({ n: a.count() }));
  if (users.n > 0) {
    throw new Error(
      `Role masih dipakai ${users.n} akun — pindah/ubah role akun itu dulu.`,
    );
  }

  await db.transaction(async (tx) => {
    await tx.orm.public.Role.where({ id: target.id }).updateFirst({ deletedAt: new Date() });
    await recordAudit(
      {
        userId: params.adminId ?? null,
        action: "DELETE",
        tableName: "Role",
        recordId: target.id,
        oldValue: { name: target.name, label: target.label, area: target.area },
        newValue: { deleted: true },
      },
      tx,
    );
  });
}
