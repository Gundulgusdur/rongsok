"use client";

import { Icon } from "./icons";

/**
 * Wrapper ikon navigasi â€” mendelegasi ke set custom (components/shell/icons).
 * API stabil: `name` = kunci menu (lib/menu.ts) / ikon tema (recycle, leaf).
 */
export function NavIcon({
  name,
  className = "h-4 w-4",
  strokeWidth = 2.3,
}: {
  name: string;
  className?: string;
  strokeWidth?: number;
}) {
  return <Icon name={name} className={className} strokeWidth={strokeWidth} />;
}

