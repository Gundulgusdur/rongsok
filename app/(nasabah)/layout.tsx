import { PortalBottomNav } from "@/components/shell/portal-bottom-nav";
import { LogoutButton } from "@/components/shell/logout-button";
import { requireNasabah } from "@/lib/dal";

export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const { user, profile } = await requireNasabah();

  return (
    <div className="min-h-screen pb-20">
      <header className="sticky top-0 z-10 border-b border-neutral-300 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-neutral-400">Portal Penabung Sampah</p>
            <p className="truncate text-sm font-semibold">
              {profile?.accountNo ? `${user.name} · ${profile.accountNo}` : user.name}
            </p>
          </div>
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto max-w-lg p-4">{children}</main>
      <PortalBottomNav permissions={user.permissions} />
    </div>
  );
}