import { LoginForm } from "./login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string }>;
}) {
  const { callbackUrl } = await searchParams;
  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-emerald-50 to-neutral-50 p-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-700 text-2xl text-white">
            ♻
          </div>
          <h1 className="font-display text-xl font-semibold tracking-tight">Bank Sampah ERP</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Masuk dengan nomor WhatsApp / email &amp; kata sandi
          </p>
        </div>
        <LoginForm callbackUrl={callbackUrl} />
        <p className="mt-6 text-center text-xs text-neutral-400">
          PT. Majestic Buana Group — Daur Ulang Plastik
        </p>
      </div>
    </main>
  );
}