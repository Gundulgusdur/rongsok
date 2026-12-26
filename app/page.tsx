import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

/** Root: lemparkan ke area sesuai role. */
export default async function RootPage() {
  const session = await auth();
  // Tanpa sesi → ke login dengan penanda error (login menampilkannya, tidak senyap).
  if (!session?.user) redirect("/login?error=SessionMissing");
  redirect(session.user.role === "ADMIN" ? "/admin" : "/portal");
}