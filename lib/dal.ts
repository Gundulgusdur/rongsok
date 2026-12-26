import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { and } from "@prisma/orm-postgres/orm-client";
import { auth } from "@/lib/auth";
import { db } from "@/prisma/db";
import { firstAllowedMenu } from "@/lib/menu";

export type SessionUser = {
  id: string;
  name: string;
  /** Nama role (Role.name) — role dinamis, bisa berubah lewat UI. */
  role: string;
  /** Label tampilan role (Role.label). */
  roleLabel: string;
  /** Area akses role: panel admin atau portal penabung. */
  area: "ADMIN" | "PORTAL";
  /** Kunci menu yang boleh diakses (Role.permissions). */
  permissions: readonly string[];
};

/** Verifikasi sesi — data role & izin diambil TERKINI dari DB (cached per render). */
export const verifySession = cache(async (): Promise<SessionUser | null> => {
  const session = await auth();
  if (!session?.user?.id) return null;

  const row = await db.orm.public.User
    .where((u) => and(u.id.eq(session.user.id), u.deletedAt.isNull()))
    .first();
  if (!row) return null;

  const role = await db.orm.public.Role.where({ name: row.role }).first();
  return {
    id: row.id,
    name: row.name,
    role: role?.name ?? row.role,
    roleLabel: role?.label ?? row.role,
    area: role?.area ?? "PORTAL",
    permissions: role?.permissions ?? [],
  };
});

/** Wajib login; redirect ke /login bila belum (bawa penanda error agar tidak senyap). */
export const requireUser = cache(async (): Promise<SessionUser> => {
  const user = await verifySession();
  if (!user) redirect("/login?error=SessionMissing");
  return user;
});

/**
 * Wajib ADMIN (area ADMIN). `perm` opsional: kunci menu yang harus dimiliki —
 * kalau tidak, dilempar ke menu pertama yang boleh diakses.
 */
export const requireAdmin = cache(async (perm?: string): Promise<SessionUser> => {
  const user = await requireUser();
  if (user.area !== "ADMIN") redirect("/portal");
  if (perm && !user.permissions.includes(perm)) {
    const fallback = firstAllowedMenu("ADMIN", user.permissions);
    redirect(fallback ? fallback.href : "/login?error=AccessDenied");
  }
  return user;
});

/**
 * Wajib NASABAH (area PORTAL); sekalian ambil profil penabungnya
 * (null bila belum didaftarkan admin). `perm` opsional: kunci menu.
 */
export const requireNasabah = cache(async (perm?: string) => {
  const user = await requireUser();
  if (user.area !== "PORTAL") redirect("/admin");
  if (perm && !user.permissions.includes(perm)) {
    const fallback = firstAllowedMenu("PORTAL", user.permissions);
    redirect(fallback ? fallback.href : "/login?error=AccessDenied");
  }
  const profile = await db.orm.public.NasabahProfile
    .where({ userId: user.id })
    .include("user")
    .first();
  return { user, profile };
});
