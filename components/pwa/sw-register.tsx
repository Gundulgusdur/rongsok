"use client";

import { useEffect } from "react";

/** Registrasi service worker PWA (offline tolerance — NFR). */
export function SwRegister() {
  useEffect(() => {
    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}