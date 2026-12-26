"use client";

import { useCallback, useEffect, useState } from "react";

export type Theme = "light" | "dark";

const KEY = "banksampah-theme";

/** Tema awal: localStorage → prefers-color-scheme → light. */
export function getInitialTheme(): Theme {
  if (typeof window === "undefined") return "light";
  try {
    const stored = localStorage.getItem(KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    /* private mode */
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyTheme(t: Theme) {
  document.documentElement.dataset.theme = t;
  try {
    localStorage.setItem(KEY, t);
  } catch {
    /* private mode */
  }
}

export function useTheme(): [Theme, (t: Theme) => void] {
  const [theme, setThemeState] = useState<Theme>("light");
  useEffect(() => {
    // sinkron via rAF (bukan setState langsung di effect — React Compiler)
    const raf = requestAnimationFrame(() => setThemeState(getInitialTheme()));
    return () => cancelAnimationFrame(raf);
  }, []);
  const set = useCallback((t: Theme) => {
    applyTheme(t);
    setThemeState(t);
  }, []);
  return [theme, set];
}
