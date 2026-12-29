"use client";

import { useEffect } from "react";
import Lenis from "lenis";

/**
 * Smooth scroll (Lenis) â€” HANYA desktop (pointer: fine), sesuai keputusan ATM.
 * Elemen dengan `data-lenis-prevent` (sidebar, tabel) tetap scroll native.
 */
export function SmoothScroll() {
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const lenis = new Lenis({ lerp: 0.12, smoothWheel: true });
    let raf = 0;
    const loop = (t: number) => {
      lenis.raf(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
    };
  }, []);
  return null;
}

