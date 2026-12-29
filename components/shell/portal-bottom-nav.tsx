"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { MENUS } from "@/lib/menu";
import { NavIcon } from "./nav-icons";

export function PortalBottomNav({ permissions }: { permissions: readonly string[] }) {
  const pathname = usePathname();
  const items = MENUS.filter(
    (m) => m.area === "PORTAL" && m.inNav && permissions.includes(m.key),
  );

  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 border-t-2 border-ink bg-paper pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-lg">
        {items.map((item) => {
          const active =
            item.href === "/portal" ? pathname === "/portal" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`flex flex-1 flex-col items-center gap-1 rounded-2xl px-1 py-2.5 text-[11px] transition ${
                active ? "font-bold text-ink" : "text-neutral-600 hover:text-ink"
              }`}
            >
              <span
                className={`flex h-9 w-12 items-center justify-center rounded-full border-2 transition ${
                  active ? "border-ink bg-emerald-300 text-ink shadow-sm" : "border-transparent"
                }`}
                aria-hidden
              >
                <NavIcon name={item.icon} className="h-5 w-5" />
              </span>
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
