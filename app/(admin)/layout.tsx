import { AdminSidebar } from "@/components/shell/admin-sidebar";
import { LogoutButton } from "@/components/shell/logout-button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { requireAdmin } from "@/lib/dal";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <AdminSidebar permissions={user.permissions} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="glass sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-neutral-300 px-4 py-2.5 md:px-6 print:hidden">
          <p className="min-w-0 truncate text-xs text-neutral-500 md:text-sm">
            Masuk sebagai{" "}
            <span className="font-medium text-neutral-800">{user.name}</span>{" "}
            <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-medium text-neutral-500">
              {user.roleLabel}
            </span>
          </p>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LogoutButton />
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}