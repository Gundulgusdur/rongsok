import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { and, or } from "@prisma/orm-postgres/orm-client";
import { db } from "@/prisma/db";

/**
 * Proteksi brute-force sederhana per identifier (in-memory, MVP).
 * Maks 5 kali gagal dalam 15 menit → kunci sementara.
 */
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const attempts = new Map<string, { count: number; firstAt: number }>();

function isLocked(key: string): boolean {
  const rec = attempts.get(key);
  if (!rec) return false;
  if (Date.now() - rec.firstAt > WINDOW_MS) {
    attempts.delete(key);
    return false;
  }
  return rec.count >= MAX_ATTEMPTS;
}

function registerFailure(key: string) {
  const rec = attempts.get(key);
  if (!rec || Date.now() - rec.firstAt > WINDOW_MS) {
    attempts.set(key, { count: 1, firstAt: Date.now() });
    return;
  }
  rec.count += 1;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: {
    strategy: "jwt",
    // "Sesi panjang untuk perangkat tepercaya" (FR-A1) — 30 hari.
    maxAge: 30 * 24 * 60 * 60,
  },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      async authorize(credentials) {
        const identifier = String(credentials?.identifier ?? "").trim();
        const password = String(credentials?.password ?? "");
        if (!identifier || !password) return null;
        if (isLocked(identifier.toLowerCase())) return null;

        const user = await db.orm.public.User
          .where((u) =>
            and(
              or(u.phone.eq(identifier), u.email.eq(identifier)),
              u.status.eq("ACTIVE"),
              u.deletedAt.isNull(),
            ),
          )
          .first();

        if (!user) {
          registerFailure(identifier.toLowerCase());
          return null;
        }

        const ok = await bcrypt.compare(password, user.passwordHash);
        if (!ok) {
          registerFailure(identifier.toLowerCase());
          return null;
        }

        attempts.delete(identifier.toLowerCase());
        // Ambil area role dari tabel Role (role dinamis) — fallback PORTAL.
        const roleRow = await db.orm.public.Role.where({ name: user.role }).first();
        return {
          id: user.id,
          name: user.name,
          role: roleRow?.name ?? user.role,
          area: roleRow?.area ?? "PORTAL",
        };
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.uid = user.id;
        token.role = (user as { role?: string }).role;
        token.area = (user as { area?: "ADMIN" | "PORTAL" }).area;
        token.name = user.name ?? "";
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.uid ?? "";
        session.user.role = token.role ?? "NASABAH";
        // Sesi lama (sebelum area ada di JWT): turunkan dari role.
        session.user.area =
          token.area ?? (token.role === "ADMIN" ? "ADMIN" : "PORTAL");
        session.user.name = token.name ?? session.user.name ?? "";
      }
      return session;
    },
  },
});