"use server";

import { signIn } from "@/lib/auth";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";

const LoginSchema = z.object({
  identifier: z.string().min(3, "Identifier minimal 3 karakter"),
  password: z.string().min(1, "Kata sandi wajib diisi"),
  callbackUrl: z.string().optional(),
});

export type LoginState = { message?: string } | undefined;

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = LoginSchema.safeParse({
    identifier: formData.get("identifier") ?? "",
    password: formData.get("password") ?? "",
    callbackUrl: formData.get("callbackUrl") || undefined,
  });

  if (!parsed.success) {
    return { message: parsed.error.issues[0]?.message ?? "Data tidak valid." };
  }

  try {
    await signIn("credentials", {
      identifier: parsed.data.identifier,
      password: parsed.data.password,
      redirect: false,
    });
  } catch {
    return { message: "Nomor/email atau kata sandi salah. Coba lagi." };
  }

  // Anti-senyap: pastikan cookie sesi benar-benar tertanam di request ini.
  // Catatan: auth() TIDAK bisa dipakai di sini — ia membaca header request masuk,
  // bukan cookie yang baru di-set signIn pada request yang sama (false negative).
  const cookieStore = await cookies();
  const sessionCookie = cookieStore
    .getAll()
    .find((c) => c.name.endsWith("-auth-token") && c.value);
  if (!sessionCookie) {
    return {
      message:
        "Login berhasil tetapi sesi tidak tersimpan. Izinkan cookie untuk situs ini (keluar dari mode privat/Incognito), lalu coba lagi.",
    };
  }

  // Redirect ke rumah role lewat "/" (cookie sudah terbukti ada → request
  // berikutnya terautentikasi; RootPage yang memilih /admin atau /portal
  // berdasarkan area role).
  const cb = parsed.data.callbackUrl;
  const safeCb =
    cb && cb.startsWith("/") && !cb.startsWith("//") && cb !== "/" ? cb : null;
  redirect(safeCb ?? "/");
}