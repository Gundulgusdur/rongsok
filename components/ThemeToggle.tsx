"use client";

import { useTheme } from "@/lib/theme";

/** Toggle light/dark — pola ThemeToggle repo referensi, di-recolor ke tema kita. */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const [theme, setTheme] = useTheme();
  const dark = theme === "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label={dark ? "Ganti ke mode terang" : "Ganti ke mode gelap"}
      title={dark ? "Mode terang" : "Mode gelap"}
      className={`flex h-9 w-9 items-center justify-center rounded-full border-2 text-base transition active:translate-y-0.5 ${
        dark
          ? "border-neutral-300 bg-neutral-100 text-amber-300 hover:bg-neutral-200"
          : "border-neutral-300 bg-surface text-neutral-700 hover:bg-neutral-100"
      } ${className}`}
    >
      <span aria-hidden>{dark ? "☀️" : "🌙"}</span>
    </button>
  );
}
