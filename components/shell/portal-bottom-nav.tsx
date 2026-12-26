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
    <nav className="glass fixed inset-x-0 bottom-0 z-20 border-t border-neutral-300 pb-[env(safe-area-inset-bottom)]">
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
                active
                  ? "font-semibold text-emerald-800"
                  : "text-neutral-500 hover:text-neutral-700"
              }`}
            >
              <span
                className={`flex h-9 w-12 items-center justify-center rounded-full transition ${
                  active ? "bg-emerald-100 text-emerald-700" : ""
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
