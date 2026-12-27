import "server-only";
import bcrypt from "bcryptjs";
import { db } from "@/prisma/db";
import { recordAudit } from "@/lib/audit";

/** Tipe client transaksi Prisma 8 (untuk dipakai lintas service). */
export type TxClient = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Nomor rekening unik berikutnya: BS-0001, BS-0002, ... */
export async function nextAccountNo(tx: TxClient): Promise<string> {
  let n = 1;
  for (;;) {
    const candidate = `BS-${String(n).padStart(4, "0")}`;
    const exists = await tx.orm.public.NasabahProfile.where({ accountNo: candidate }).first();
    if (!exists) return candidate;
    n += 1;
  }
}

/** Pendaftaran Nasabah oleh Admin (FR-A2): user + profil penabung. */
export async function registerNasabah(params: {
  name: string;
  phone: string;
  email?: string;
  password: string;
  nik?: string;
  address?: string;
  bankName?: string;
  bankAccountNo?: string;
  defaultMethod?: "CASH" | "TRANSFER";
  accountNo?: string;
  adminId?: string;
  /** Nama role (Role.name) — default NASABAH; bisa role portal lain. */
  roleName?: string;
  kecamatan?: string;
}) {
  const phone = params.phone.trim();
  const email = params.email?.trim() || null;

  return db.transaction(async (tx) => {
    const phoneExists = await tx.orm.public.User.where({ phone }).first();
    if (phoneExists) throw new Error("Nomor WhatsApp sudah terdaftar.");
    if (email) {
      const emailExists = await tx.orm.public.User.where({ email }).first();
      if (emailExists) throw new Error("Email sudah terdaftar.");
    }

    const accountNo = params.accountNo?.trim() || (await nextAccountNo(tx));
    const accountExists = await tx.orm.public.NasabahProfile
      .where({ accountNo })
      .first();
    if (accountExists) throw new Error(`Nomor rekening ${accountNo} sudah dipakai.`);

    const user = await tx.orm.public.User.create({
      role: params.roleName ?? "NASABAH",
      name: params.name.trim(),
      phone,
      email,
      passwordHash: await bcrypt.hash(params.password, 10),
      status: "ACTIVE",
    });
    const profile = await tx.orm.public.NasabahProfile.create({
      userId: user.id,
      accountNo,
      nik: params.nik?.trim() || null,
      address: params.address?.trim() || null,
      kecamatan: params.kecamatan?.trim() || null,
      bankName: params.bankName?.trim() || null,
      bankAccountNo: params.bankAccountNo?.trim() || null,
      defaultMethod: params.defaultMethod ?? "CASH",
      balance: "0",
    });

    await recordAudit(
      {
        userId: params.adminId ?? null,
        action: "CREATE",
        tableName: "User",
        recordId: user.id,
        newValue: { name: params.name, phone, accountNo, role: params.roleName ?? "NASABAH" },
      },
      tx,
    );
    return { user, profile };
  });
}

/** Aktifasi / nonaktifasi akun (RBAC: Admin). */
export async function setNasabahStatus(params: {
  userId: string;
  status: "ACTIVE" | "INACTIVE";
  adminId?: string;
}) {
  const before = await db.orm.public.User.where({ id: params.userId }).first();
  if (!before) throw new Error("User tidak ditemukan.");
  const updated = await db.orm.public.User
    .where({ id: params.userId })
    .updateFirst({ status: params.status });
  await recordAudit({
    userId: params.adminId ?? null,
    action: "UPDATE",
    tableName: "User",
    recordId: params.userId,
    oldValue: { status: before.status },
    newValue: { status: params.status },
  });
  return updated;
}

/** Reset kata sandi oleh Admin. */
export async function resetNasabahPassword(params: {
  userId: string;
  newPassword: string;
  adminId?: string;
}) {
  if (!params.newPassword || params.newPassword.length < 6) {
    throw new Error("Kata sandi minimal 6 karakter.");
  }
  const updated = await db.orm.public.User
    .where({ id: params.userId })
    .updateFirst({ passwordHash: await bcrypt.hash(params.newPassword, 10) });
  await recordAudit({
    userId: params.adminId ?? null,
    action: "UPDATE",
    tableName: "User",
    recordId: params.userId,
    newValue: { passwordReset: true },
  });
  return updated;
}

/** Edit profil dasar oleh Nasabah sendiri (FR: edit profil dasar). */
export async function updateNasabahProfile(params: {
  userId: string;
  name?: string;
  address?: string;
  kecamatan?: string;
  bankName?: string;
  bankAccountNo?: string;
  defaultMethod?: "CASH" | "TRANSFER";
}) {
  const user = await db.orm.public.User.where({ id: params.userId }).first();
  if (!user) throw new Error("User tidak ditemukan.");
  if (params.name?.trim()) {
    await db.orm.public.User
      .where({ id: params.userId })
      .updateFirst({ name: params.name.trim() });
  }
  const profile = await db.orm.public.NasabahProfile
    .where({ userId: params.userId })
    .first();
  if (!profile) throw new Error("Profil tidak ditemukan.");
  await db.orm.public.NasabahProfile
    .where({ id: profile.id })
    .updateFirst({
      address: params.address?.trim() || null,
      kecamatan: params.kecamatan?.trim() || null,
      bankName: params.bankName?.trim() || null,
      bankAccountNo: params.bankAccountNo?.trim() || null,
      defaultMethod: params.defaultMethod ?? profile.defaultMethod,
    });
  await recordAudit({
    userId: params.userId,
    action: "UPDATE",
    tableName: "NasabahProfile",
    recordId: profile.id,
  });
}

/** Ganti kata sandi oleh Nasabah sendiri (verifikasi sandi lama). */
export async function changeNasabahPassword(params: {
  userId: string;
  currentPassword: string;
  newPassword: string;
}) {
  const user = await db.orm.public.User.where({ id: params.userId }).first();
  if (!user) throw new Error("User tidak ditemukan.");
  const ok = await bcrypt.compare(params.currentPassword, user.passwordHash);
  if (!ok) throw new Error("Kata sandi saat ini salah.");
  if (!params.newPassword || params.newPassword.length < 6) {
    throw new Error("Kata sandi baru minimal 6 karakter.");
  }
  await db.orm.public.User
    .where({ id: params.userId })
    .updateFirst({ passwordHash: await bcrypt.hash(params.newPassword, 10) });
}