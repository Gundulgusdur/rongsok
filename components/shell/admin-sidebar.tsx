"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ADMIN_NAV } from "./nav-data";

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <>
      {/* Sidebar desktop */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-neutral-200 bg-white md:flex print:hidden">
        <div className="flex items-center gap-2 border-b border-neutral-200 px-4 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-700 text-lg text-white">
            ♻
          </div>
          <div>
            <p className="font-display text-sm font-semibold leading-tight tracking-tight">Bank Sampah</p>
            <p className="text-[11px] text-neutral-400">Panel Admin</p>
          </div>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-2">
          {ADMIN_NAV.map((item) => {
            const active =
              item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm ${
                  active
                    ? "bg-emerald-50 font-semibold text-emerald-700"
                    : "text-neutral-600 hover:bg-neutral-50"
                }`}
              >
                <span aria-hidden>{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Nav chip horizontal untuk mobile/tablet */}
      <div className="sticky top-0 z-10 flex gap-1.5 overflow-x-auto border-b border-neutral-200 bg-white px-3 py-2 md:hidden print:hidden">
        {ADMIN_NAV.map((item) => {
          const active =
            item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs ${
                active ? "bg-emerald-600 font-semibold text-white" : "bg-neutral-100 text-neutral-600"
              }`}
            >
              <span aria-hidden>{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </div>
    </>
  );
}