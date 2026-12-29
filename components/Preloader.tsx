"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/shell/icons";

const KEY = "banksampah-preloaded";

/** Splash singkat sekali per sesi (sessionStorage) â€” pola Preloader repo referensi. */
export function Preloader() {
  const [done, setDone] = useState(true);

  useEffect(() => {
    let seen = false;
    try {
      seen = sessionStorage.getItem(KEY) === "1";
    } catch {
      /* private mode */
    }
    if (seen || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const raf = requestAnimationFrame(() => setDone(false));
    const t = setTimeout(() => {
      setDone(true);
      try {
        sessionStorage.setItem(KEY, "1");
      } catch {
        /* private mode */
      }
    }, 900);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t);
    };
  }, []);

  if (done) return null;

  return (
    <div className="preloader" aria-hidden>
      <div className="preloader-mark">
        <Icon name="recycle" className="h-7 w-7" strokeWidth={2.4} />
      </div>
      <div className="preloader-bar">
        <span />
      </div>
      <p className="preloader-text">Bank Sampah ERP</p>
    </div>
  );
}

