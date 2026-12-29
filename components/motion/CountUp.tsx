"use client";

import { useEffect, useRef, useState } from "react";
import { useInView, useReducedMotion } from "framer-motion";
import { formatIDR, formatKg, formatNumber } from "@/lib/format";

/** Format angka di dalam client (function prop tidak bisa lintas serverâ†’client). */
const FORMATS = {
  kg: (n: number) => formatKg(n),
  int: (n: number) => formatNumber(n),
  idr: (n: number) => formatIDR(n),
} as const;

/** Angka count-up saat masuk viewport (kartu statistik). */
export function CountUp({
  value,
  kind = "int",
  duration = 900,
  className = "",
}: {
  value: number;
  kind?: keyof typeof FORMATS;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-20px" });
  const reduce = useReducedMotion();
  const [n, setN] = useState(0);

  useEffect(() => {
    if (!inView) return;
    let raf = 0;
    if (reduce) {
      raf = requestAnimationFrame(() => setN(value));
      return () => cancelAnimationFrame(raf);
    }
    const t0 = performance.now();
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3); // easeOutCubic â€” mendarat tegas
      setN(value * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, duration, reduce]);

  return (
    <span ref={ref} className={className}>
      {FORMATS[kind](n)}
    </span>
  );
}

