import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      /** Nama role (Role.name) — role dinamis. */
      role: string;
      /** Area akses role. */
      area: "ADMIN" | "PORTAL";
      name: string;
    } & DefaultSession["user"];
  }
}

// JWT dideklarasikan di @auth/core/jwt (next-auth/jwt hanya re-export),
// jadi augmentasi harus menyasar modul deklaratifnya.
declare module "@auth/core/jwt" {
  interface JWT {
    uid?: string;
    role?: string;
    area?: "ADMIN" | "PORTAL";
  }
}