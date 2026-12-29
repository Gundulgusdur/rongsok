"use client";

import { useEffect } from "react";

/** Registrasi service worker PWA (offline tolerance — NFR). */
export function SwRegister() {
  useEffect(() => {
    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      // updateViaCache:none — selalu unduh sw.js terbaru (buang SW basi dari cache HTTP)
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .catch(() => {});
    }
  }, []);
  return null;
}

