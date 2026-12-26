import { LoginForm } from "./login-form";

/** Pesan ramah untuk kode error Auth.js pada query string (?error=...). */
const ERROR_MESSAGES: Record<string, string> = {
  CredentialsSignin: "Nomor/email atau kata sandi salah. Coba lagi.",
  AccessDenied: "Akun tidak aktif atau akses ditolak. Hubungi admin.",
  Configuration: "Konfigurasi autentikasi bermasalah. Hubungi admin.",
  SessionExpired: "Sesi berakhir. Silakan masuk kembali.",
  SessionMissing:
    "Sesi tidak ditemukan atau sudah berakhir — silakan masuk kembali. (Kalau ini terus terjadi tepat setelah login, izinkan cookie untuk situs ini.)",
  OAuthAccountNotLinked: "Akun terhubung tidak cocok. Gunakan akun lain.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; error?: string }>;
}) {
  const { callbackUrl, error } = await searchParams;
  const errorMessage = error
    ? (ERROR_MESSAGES[error] ?? "Gagal masuk. Silakan coba lagi.")
    : undefined;
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-emerald-50 to-neutral-50 p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-700 text-2xl text-white">
            ♻
          </div>
          <h1 className="font-display text-xl font-extrabold tracking-tight">Bank Sampah ERP</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Masuk dengan nomor WhatsApp / email &amp; kata sandi
          </p>
        </div>
        <LoginForm callbackUrl={callbackUrl} initialError={errorMessage} />
        <p className="mt-6 text-center text-xs text-neutral-400">
          PT. Majestic Buana Group — Daur Ulang Plastik
        </p>
      </div>
    </main>
  );
}