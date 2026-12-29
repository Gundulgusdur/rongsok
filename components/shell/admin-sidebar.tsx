"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { adminMenusByGroup } from "@/lib/menu";
import { NavIcon } from "./nav-icons";

export function AdminSidebar({
  permissions,
  user,
}: {
  permissions: readonly string[];
  user: { name: string; roleLabel: string };
}) {
  const pathname = usePathname();
  const sections = adminMenusByGroup(permissions);

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  return (
    <>
      {/* Sidebar desktop — grup + item menu gaya Saweria (bersih, active jelas) */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-ink/20 bg-paper md:flex print:hidden">
        {/* Brand header */}
        <div className="flex items-center gap-2.5 border-b border-ink/20 px-4 py-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-ink bg-blue-600 text-white shadow-sm">
            <NavIcon name="recycle" className="h-5 w-5" strokeWidth={2.2} />
          </div>
          <div>
            <p className="font-display text-sm font-extrabold leading-tight tracking-tight text-ink">
              Bank Sampah
            </p>
            <p className="text-[11px] font-medium text-neutral-500">Panel Admin</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-2" data-lenis-prevent>
          {sections.map(({ group, items }) => (
            <div key={group.key} className="mb-2">
              {/* Grup label */}
              <div className="flex items-center gap-1.5 px-3 pb-1 pt-2 text-[10px] font-extrabold uppercase tracking-widest text-neutral-400">
                {group.label}
              </div>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-all duration-150 ${
                        active
                          ? "bg-blue-600 text-white shadow-sm"
                          : "text-neutral-600 hover:bg-neutral-100 hover:text-ink"
                      }`}
                    >
                      <NavIcon
                        name={item.icon}
                        className={`h-4 w-4 shrink-0 ${
                          active ? "text-white" : "text-neutral-400"
                        }`}
                      />
                      <span className={active ? "font-semibold" : "font-medium"}>
                        {item.label}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Spacer sebelum profil */}
          <div className="flex-1" />

          {/* User profile section (mirip Saweria) */}
          <div className="px-4 py-3">
            <div className="flex items-center gap-2.5 rounded-lg border border-ink/20 bg-white p-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-ink/20 bg-neutral-100 text-ink">
                <NavIcon name="profil" className="h-5 w-5" strokeWidth={2} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-ink truncate">
                  {user.name}
                </p>
                <p className="text-[11px] font-medium text-neutral-500 truncate">
                  {user.roleLabel}
                </p>
              </div>
              <button className="ml-auto p-1.5 rounded-md text-neutral-400 hover:bg-neutral-100 hover:text-ink transition" aria-label="Profil">
                <NavIcon name="arrow-up-right" className="h-4 w-4" strokeWidth={2} />
              </button>
            </div>
            <div className="mt-3">
              <Link
                href="/api/auth/signout"
                className="flex w-full items-center gap-2 rounded-lg border border-ink/20 bg-white px-3 py-2 text-sm font-medium text-neutral-600 hover:bg-neutral-50 hover:text-red-600 hover:border-red-200 transition"
              >
                <NavIcon name="logout" className="h-4 w-4" strokeWidth={2} />
                Keluar
              </Link>
            </div>
          </div>
        </nav>
      </aside>

      {/* Nav chip horizontal untuk mobile/tablet (urut grup) */}
      <div
        className="sticky top-0 z-10 flex gap-1.5 overflow-x-auto border-b border-ink/20 bg-paper px-3 py-2 md:hidden print:hidden"
        data-lenis-prevent
      >
        {sections.flatMap(({ items }) => items).map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex shrink-0 items-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-xs transition active:scale-[0.97] ${
              isActive(item.href)
                ? "border-ink bg-blue-200 font-bold text-ink shadow-sm"
                : "border-ink bg-surface text-ink"
            }`}
          >
            <NavIcon name={item.icon} className="h-4 w-4 shrink-0" />
            {item.label}
          </Link>
        ))}
      </div>
    </>
  );
}
