import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";

/** Root: lemparkan ke area sesuai role. */
export default async function RootPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");
  redirect(session.user.role === "ADMIN" ? "/admin" : "/portal");
}