"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { adminMenusByGroup } from "@/lib/menu";
import { NavIcon } from "./nav-icons";

/** Warna chip per grup — kombinasi 4-6 palet neo-brutal. */
const GROUP_COLORS: Record<string, string> = {
  ringkasan: "bg-emerald-300",
  transaksi: "bg-blue-200",
  produksi: "bg-orange-300",
  penjualan: "bg-red-300",
  keuangan: "bg-amber-300",
  aset: "bg-sky-300",
  pengaturan: "bg-emerald-300",
  analitik: "bg-orange-300",
};

export function AdminSidebar({ permissions }: { permissions: readonly string[] }) {
  const pathname = usePathname();
  const sections = adminMenusByGroup(permissions);

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  return (
    <>
      {/* Sidebar desktop — ter-grup + chip warna per grup (neo-brutal) */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r-2 border-ink bg-paper md:flex print:hidden">
        <div className="flex items-center gap-2 border-b-2 border-ink px-4 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-ink bg-emerald-300 text-ink shadow-sm">
            <NavIcon name="recycle" className="h-5 w-5" strokeWidth={2.4} />
          </div>
          <div>
            <p className="font-display text-sm font-extrabold leading-tight tracking-tight">Bank Sampah</p>
            <p className="text-[11px] font-medium text-neutral-500">Panel Admin</p>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto p-2" data-lenis-prevent>
          {sections.map(({ group, items }) => (
            <div key={group.key} className="mb-1">
              <div className="flex items-center gap-1.5 px-3 pb-1 pt-3 text-[10px] font-extrabold uppercase tracking-wider text-neutral-500">
                <span
                  className={`flex h-4 w-4 items-center justify-center rounded-[5px] border-2 border-ink ${GROUP_COLORS[group.key] ?? "bg-emerald-300"}`}
                >
                  <NavIcon name={group.icon} className="h-2.5 w-2.5 text-ink" strokeWidth={3} />
                </span>
                {group.label}
              </div>
              <div className="space-y-1">
                {items.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2.5 rounded-xl border-2 px-3 py-2 text-sm transition ${
                      isActive(item.href)
                        ? "border-ink bg-emerald-300 font-bold text-ink shadow-sm"
                        : "border-transparent text-neutral-700 hover:border-ink hover:bg-surface"
                    }`}
                  >
                    <NavIcon name={item.icon} className="h-4 w-4 shrink-0" />
                    {item.label}
                  </Link>
                ))}
              </div>
              <hr className="mx-3 mt-2 border-ink/15" />
            </div>
          ))}
        </nav>
      </aside>

      {/* Nav chip horizontal untuk mobile/tablet (urut grup) */}
      <div
        className="sticky top-0 z-10 flex gap-1.5 overflow-x-auto border-b-2 border-ink bg-paper px-3 py-2 md:hidden print:hidden"
        data-lenis-prevent
      >
        {sections.flatMap(({ items }) => items).map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`flex shrink-0 items-center gap-1.5 rounded-xl border-2 px-3.5 py-2 text-xs transition active:scale-[0.97] ${
              isActive(item.href)
                ? "border-ink bg-emerald-300 font-bold text-ink shadow-sm"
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
