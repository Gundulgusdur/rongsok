"use server";

import { signIn } from "@/lib/auth";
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

  // Verifikasi sesi DITUNDA ke request berikutnya (RootPage / proxy / DAL):
  // cookie sesi tidak selalu terbaca dari store di request yang sama dengan
  // signIn (false negative), tapi pasti terkirim di request berikutnya.
  // Kalau sesi benar-benar tidak terbentuk, halaman tujuan memantul ke
  // /login?error=SessionMissing yang menampilkan pesan — tidak pernah senyap.
  const cb = parsed.data.callbackUrl;
  const safeCb =
    cb && cb.startsWith("/") && !cb.startsWith("//") && cb !== "/" ? cb : null;
  redirect(safeCb ?? "/");
}