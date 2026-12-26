import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/prisma/db";

export type SessionUser = {
  id: string;
  name: string;
  role: "ADMIN" | "NASABAH";
};

/** Verifikasi sesi (DAL pattern — memoized per render pass). */
export const verifySession = cache(async (): Promise<SessionUser | null> => {
  const session = await auth();
  if (!session?.user?.id) return null;
  return {
    id: session.user.id,
    name: session.user.name ?? "",
    role: session.user.role,
  };
});

/** Wajib login; redirect ke /login bila belum (bawa penanda error agar tidak senyap). */
export const requireUser = cache(async (): Promise<SessionUser> => {
  const user = await verifySession();
  if (!user) redirect("/login?error=SessionMissing");
  return user;
});

/** Wajib ADMIN. */
export const requireAdmin = cache(async (): Promise<SessionUser> => {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/portal");
  return user;
});

/** Wajib NASABAH; sekalian ambil profil penabungnya (null bila belum didaftarkan admin). */
export const requireNasabah = cache(async () => {
  const user = await requireUser();
  if (user.role !== "NASABAH") redirect("/admin");
  const profile = await db.orm.public.NasabahProfile
    .where({ userId: user.id })
    .include("user")
    .first();
  return { user, profile };
});