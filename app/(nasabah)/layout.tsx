import { PortalBottomNav } from "@/components/shell/portal-bottom-nav";
import { LogoutButton } from "@/components/shell/logout-button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CONTENT } from "@/lib/content";
import { requireNasabah } from "@/lib/dal";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const { user, profile } = await requireNasabah();

  return (
    <div className="min-h-screen pb-20">
      <header className="glass sticky top-0 z-10 border-b border-neutral-300 px-4 py-3">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-neutral-400">{CONTENT.portal.greeting}</p>
            <p className="truncate text-sm font-semibold">
              {profile?.accountNo ? `${user.name} · ${profile.accountNo}` : user.name}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-lg p-4">{children}</main>
      <PortalBottomNav permissions={user.permissions} />
    </div>
  );
}