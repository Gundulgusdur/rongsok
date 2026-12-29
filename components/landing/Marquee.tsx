"use client";

import type { ReactNode } from "react";

/** Teks berjalan tanpa henti (CSS-only) â€” ala TechMarquee abel-portfolio. */
export function Marquee({ children }: { children: ReactNode }) {
  return (
    <div className="marquee" aria-hidden>
      <div>
        {children}
        {children}
      </div>
    </div>
  );
}

