"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { adminMenusByGroup } from "@/lib/menu";
import { NavIcon } from "./nav-icons";

export function AdminSidebar({ permissions }: { permissions: readonly string[] }) {
  const pathname = usePathname();
  const sections = adminMenusByGroup(permissions);

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  return (
    <>
      {/* Sidebar desktop — ter-grup mengikuti alur bisnis (pola SB Admin 2) */}
      <aside className="glass sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-neutral-300 md:flex print:hidden">
        <div className="flex items-center gap-2 border-b border-neutral-300 px-4 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600 text-white">
            <NavIcon name="recycle" className="h-5 w-5" strokeWidth={2.4} />
          </div>
          <div>
            <p className="font-display text-sm font-extrabold leading-tight tracking-tight">Bank Sampah</p>
            <p className="text-[11px] text-neutral-400">Panel Admin</p>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto p-2" data-lenis-prevent>
          {sections.map(({ group, items }) => (
            <div key={group.key} className="mb-1">
              <div className="flex items-center gap-1.5 px-3 pb-1 pt-3 text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                <NavIcon name={group.icon} className="h-3 w-3" strokeWidth={2.6} />
                {group.label}
              </div>
              <div className="space-y-0.5">
                {items.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition ${
                      isActive(item.href)
                        ? "bg-emerald-50 font-semibold text-emerald-700"
                        : "text-neutral-600 hover:bg-neutral-50"
                    }`}
                  >
                    <NavIcon name={item.icon} className="h-4 w-4 shrink-0" />
                    {item.label}
                  </Link>
                ))}
              </div>
              <hr className="mx-3 mt-2 border-neutral-200" />
            </div>
          ))}
        </nav>
      </aside>

      {/* Nav chip horizontal untuk mobile/tablet (urut grup) */}
      <div
        className="glass sticky top-0 z-10 flex gap-1.5 overflow-x-auto border-b border-neutral-300 px-3 py-2 md:hidden print:hidden"
        data-lenis-prevent
      >
        {sections.flatMap(({ items }) => items).map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs transition active:scale-[0.97] ${
              isActive(item.href)
                ? "bg-emerald-600 font-semibold text-white"
                : "bg-neutral-100 text-neutral-600"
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
