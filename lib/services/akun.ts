import "server-only";
import bcrypt from "bcryptjs";
import { and } from "@prisma/orm-postgres/orm-client";
import { db } from "@/prisma/db";
import { recordAudit } from "@/lib/audit";
import { getRoleByName, roleNamesByArea, type RoleArea } from "@/lib/roles";
import { registerNasabah, resetNasabahPassword, nextAccountNo, type TxClient } from "./nasabah";

/** Nama role (Role.name) — role dinamis, bukan enum lagi. */
export type AkunRole = string;
export type AkunStatus = "ACTIVE" | "INACTIVE" | "PENDING";

/** Cek unik phone/email (kecuali milik user sendiri). */
async function assertUnique(
  tx: TxClient,
  params: { userId?: string; phone: string; email: string | null },
) {
  const phoneDup = await tx.orm.public.User.where((u) =>
    params.userId ? and(u.phone.eq(params.phone), u.id.neq(params.userId)) : u.phone.eq(params.phone),
  ).first();
  if (phoneDup) throw new Error("Nomor WhatsApp sudah dipakai akun lain.");
  if (params.email) {
    const emailDup = await tx.orm.public.User.where((u) =>
      params.userId
        ? and(u.email.eq(params.email as string), u.id.neq(params.userId))
        : u.email.eq(params.email as string),
    ).first();
    if (emailDup) throw new Error("Email sudah dipakai akun lain.");
  }
}

/** Jumlah admin aktif selain akun tertentu (guard "minimal satu admin"). */
async function activeAdminCount(excludeUserId: string): Promise<number> {
  const adminRoleNames = await roleNamesByArea("ADMIN");
  if (adminRoleNames.length === 0) return 0;
  const users = await db.orm.public.User
    .where((u) =>
      and(
        u.role.in(adminRoleNames),
        u.status.eq("ACTIVE"),
        u.deletedAt.isNull(),
        u.id.neq(excludeUserId),
      ),
    )
    .aggregate((a) => ({ n: a.count() }));
  return users.n;
}

/**
 * Buat akun baru (Manajemen Akun & Role).
 * - Role area PORTAL → delegasi ke registerNasabah (user + profil + no. rekening otomatis).
 * - Role area ADMIN → user murni (tanpa profil penabung).
 */
export async function createAkun(params: {
  role: AkunRole;
  name: string;
  phone: string;
  email?: string;
  password: string;
  branchId?: string;
  adminId?: string;
}) {
  const phone = params.phone.trim();
  const email = params.email?.trim() || null;
  const name = params.name.trim();

  if (!name) throw new Error("Nama wajib diisi.");
  if (!phone) throw new Error("Nomor WhatsApp wajib diisi.");
  if (!params.password || params.password.length < 6) {
    throw new Error("Kata sandi minimal 6 karakter.");
  }

  const roleRow = await getRoleByName(params.role);
  if (!roleRow) throw new Error("Role tidak dikenal — pilih role yang valid.");

  if (roleRow.area === "PORTAL") {
    return registerNasabah({
      name,
      phone,
      email: email ?? undefined,
      password: params.password,
      roleName: roleRow.name,
      adminId: params.adminId,
    });
  }

  return db.transaction(async (tx) => {
    await assertUnique(tx, { phone, email });
    const user = await tx.orm.public.User.create({
      role: roleRow.name,
      name,
      phone,
      email,
      passwordHash: await bcrypt.hash(params.password, 10),
      status: "ACTIVE" as const,
      branchId: params.branchId || null,
    });
    await recordAudit(
      {
        userId: params.adminId ?? null,
        action: "CREATE",
        tableName: "User",
        recordId: user.id,
        newValue: { name, phone, email, role: roleRow.name, status: "ACTIVE" },
      },
      tx,
    );
    return { user, profile: null };
  });
}

/**
 * Edit akun: nama, WA, email, role, cabang, status.
 * Guard: tak bisa ubah role/status diri sendiri (bila role-nya area ADMIN);
 * jaga ≥1 akun ADMIN-area aktif; turun ke role PORTAL → otomatis dibikinkan
 * profil tabungan.
 */
export async function updateAkun(params: {
  userId: string;
  currentAdminId: string;
  name?: string;
  phone?: string;
  email?: string | null;
  role?: AkunRole;
  branchId?: string | null;
  status?: "ACTIVE" | "INACTIVE" | "PENDING";
}) {
  const target = await db.orm.public.User.where({ id: params.userId }).first();
  if (!target || target.deletedAt) throw new Error("Akun tidak ditemukan.");

  const targetRole = await getRoleByName(target.role);
  if (!targetRole) throw new Error("Role akun tidak dikenal — perbaiki dulu di /admin/roles.");

  const nextRoleName = params.role ?? target.role;
  const nextRole = await getRoleByName(nextRoleName);
  if (!nextRole) throw new Error("Role tujuan tidak dikenal.");

  const nextStatus = params.status ?? target.status;
  const isSelf = target.id === params.currentAdminId;
  const staysAdmin = targetRole.area === "ADMIN" && nextRole.area === "ADMIN";

  if (
    isSelf &&
    targetRole.area === "ADMIN" &&
    (nextRole.area !== "ADMIN" || nextStatus !== "ACTIVE")
  ) {
    throw new Error("Tidak dapat mengubah role/status akun sendiri — minta admin lain.");
  }

  // Selalu jaga minimal satu akun ADMIN-area aktif selain akun yang diubah.
  if (targetRole.area === "ADMIN" && !staysAdmin) {
    const other = await activeAdminCount(target.id);
    if (other === 0) {
      throw new Error("Minimal satu akun ADMIN aktif harus tetap ada.");
    }
  }

  const name = params.name?.trim();
  const phone = params.phone?.trim();
  const email = params.email === undefined ? undefined : params.email?.trim() || null;

  if (name !== undefined && !name) throw new Error("Nama tidak boleh kosong.");
  if (phone !== undefined && !phone) throw new Error("Nomor WhatsApp tidak boleh kosong.");

  return db.transaction(async (tx) => {
    if ((phone && phone !== target.phone) || (email !== undefined && email !== target.email)) {
      await assertUnique(tx, {
        userId: target.id,
        phone: phone ?? target.phone,
        email: email === undefined ? target.email : email,
      });
    }

    const data: {
      name?: string;
      phone?: string;
      email?: string | null;
      role?: string;
      branchId?: string | null;
      status?: "ACTIVE" | "INACTIVE" | "PENDING";
    } = {};
    if (name !== undefined) data.name = name;
    if (phone !== undefined) data.phone = phone;
    if (email !== undefined) data.email = email;
    if (params.role !== undefined) data.role = nextRole.name;
    if (params.branchId !== undefined) data.branchId = params.branchId || null;
    if (params.status !== undefined) data.status = params.status;

    await tx.orm.public.User.where({ id: target.id }).updateFirst(data);

    // Turun ke role PORTAL: siapkan profil penabung agar portal-nya valid.
    if (targetRole.area === "ADMIN" && nextRole.area === "PORTAL") {
      const existing = await tx.orm.public.NasabahProfile
        .where({ userId: target.id })
        .first();
      if (!existing) {
        const accountNo = await nextAccountNo(tx);
        await tx.orm.public.NasabahProfile.create({
          userId: target.id,
          accountNo,
          balance: "0",
          defaultMethod: "CASH" as const,
        });
      }
    }

    await recordAudit(
      {
        userId: params.currentAdminId,
        action: "UPDATE",
        tableName: "User",
        recordId: target.id,
        oldValue: {
          name: target.name,
          phone: target.phone,
          email: target.email,
          role: target.role,
          branchId: target.branchId,
          status: target.status,
        },
        newValue: { ...data },
      },
      tx,
    );

    return tx.orm.public.User.where({ id: target.id }).first();
  });
}

/** Reset kata sandi oleh Admin (berlaku untuk semua role). */
export async function resetAkunPassword(params: {
  userId: string;
  newPassword: string;
  adminId?: string;
}) {
  return resetNasabahPassword(params);
}

/** Soft delete akun (tetap ada di audit; tak bisa dihapus sendiri / admin terakhir). */
export async function softDeleteAkun(params: { userId: string; currentAdminId: string }) {
  const target = await db.orm.public.User.where({ id: params.userId }).first();
  if (!target || target.deletedAt) throw new Error("Akun tidak ditemukan.");
  if (target.id === params.currentAdminId) {
    throw new Error("Tidak dapat menghapus akun sendiri — minta admin lain.");
  }

  const targetRole = await getRoleByName(target.role);
  if (targetRole?.area === "ADMIN") {
    const other = await activeAdminCount(target.id);
    if (other === 0) throw new Error("Minimal satu akun ADMIN aktif harus tetap ada.");
  }

  return db.transaction(async (tx) => {
    await tx.orm.public.User.where({ id: target.id }).updateFirst({
      deletedAt: new Date(),
      status: "INACTIVE" as const,
    });
    await recordAudit(
      {
        userId: params.currentAdminId,
        action: "DELETE",
        tableName: "User",
        recordId: target.id,
        oldValue: { name: target.name, phone: target.phone, role: target.role, status: target.status },
        newValue: { deleted: true },
      },
      tx,
    );
  });
}

/** Tipe exported untuk halaman. */
export type { RoleArea };
