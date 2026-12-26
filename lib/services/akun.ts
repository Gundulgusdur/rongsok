import "server-only";
import bcrypt from "bcryptjs";
import { and } from "@prisma/orm-postgres/orm-client";
import { db } from "@/prisma/db";
import { recordAudit } from "@/lib/audit";
import { registerNasabah, resetNasabahPassword, nextAccountNo, type TxClient } from "./nasabah";

export type AkunRole = "ADMIN" | "NASABAH";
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

/**
 * Buat akun baru (FR: Manajemen Akun & Role).
 * - NASABAH → delegasi ke registerNasabah (user + profil + no. rekening otomatis).
 * - ADMIN → user murni (tanpa profil penabung).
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

  if (params.role === "NASABAH") {
    return registerNasabah({
      name,
      phone,
      email: email ?? undefined,
      password: params.password,
      adminId: params.adminId,
    });
  }

  return db.transaction(async (tx) => {
    await assertUnique(tx, { phone, email });
    const user = await tx.orm.public.User.create({
      role: "ADMIN" as const,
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
        newValue: { name, phone, email, role: "ADMIN", status: "ACTIVE" },
      },
      tx,
    );
    return { user, profile: null };
  });
}

/**
 * Edit akun: nama, WA, email, role, cabang, status.
 * Guard: tak bisa ubah role/status diri sendiri; jaga ≥1 ADMIN aktif;
 * ADMIN → NASABAH otomatis dapat profil + no. rekening.
 */
export async function updateAkun(params: {
  userId: string;
  currentAdminId: string;
  name?: string;
  phone?: string;
  email?: string | null;
  role?: AkunRole;
  branchId?: string | null;
  status?: AkunStatus;
}) {
  const target = await db.orm.public.User.where({ id: params.userId }).first();
  if (!target || target.deletedAt) throw new Error("Akun tidak ditemukan.");

  const isSelf = target.id === params.currentAdminId;
  const nextRole = params.role ?? target.role;
  const nextStatus = params.status ?? target.status;

  if (isSelf && (nextRole !== "ADMIN" || nextStatus !== "ACTIVE")) {
    throw new Error("Tidak dapat mengubah role/status akun sendiri — minta admin lain.");
  }

  // Selalu jaga minimal satu ADMIN aktif selain akun yang diubah.
  if (target.role === "ADMIN" && (nextRole !== "ADMIN" || nextStatus !== "ACTIVE")) {
    const otherAdmin = await db.orm.public.User.where((u) =>
      and(
        u.role.eq("ADMIN"),
        u.status.eq("ACTIVE"),
        u.deletedAt.isNull(),
        u.id.neq(target.id),
      ),
    ).first();
    if (!otherAdmin) {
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
      role?: AkunRole;
      branchId?: string | null;
      status?: AkunStatus;
    } = {};
    if (name !== undefined) data.name = name;
    if (phone !== undefined) data.phone = phone;
    if (email !== undefined) data.email = email;
    if (params.role !== undefined) data.role = params.role;
    if (params.branchId !== undefined) data.branchId = params.branchId || null;
    if (params.status !== undefined) data.status = params.status;

    await tx.orm.public.User.where({ id: target.id }).updateFirst(data);

    // Demosi ADMIN → NASABAH: siapkan profil penabung agar portal-nya valid.
    if (target.role === "ADMIN" && nextRole === "NASABAH") {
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
  if (target.role === "ADMIN") {
    const otherAdmin = await db.orm.public.User.where((u) =>
      and(
        u.role.eq("ADMIN"),
        u.status.eq("ACTIVE"),
        u.deletedAt.isNull(),
        u.id.neq(target.id),
      ),
    ).first();
    if (!otherAdmin) throw new Error("Minimal satu akun ADMIN aktif harus tetap ada.");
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
