/* Service Worker v3 — aman-auth:
 * - /login & / (root) selalu network-only: tidak pernah di-cache, tidak pernah
 *   disajikan sebagai fallback halaman lain (mencegah "kembali ke login tanpa pesan").
 * - Halaman lain: network-first + fallback cache halaman yang sama (offline tolerance).
 * - Tidak ada lagi fallback cache → /login.
 */
const CACHE = "banksampah-v3-auth-safe";

/** Path yang tidak boleh pernah masuk cache / disajikan dari cache. */
const NEVER_CACHE = ["/login", "/"];

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // API (dinamis) & HMR dev: network-only
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/_next/")) return;
  // Auth & halaman root: network-only, tidak pernah di-cache
  if (NEVER_CACHE.includes(url.pathname)) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        // Hanya cache respons sukses (200) agar error basi tidak tertanam.
        if (response.ok) {
          const copy = response.clone();
          caches
            .open(CACHE)
            .then((cache) => cache.put(request, copy))
            .catch(() => {});
        }
        return response;
      })
      .catch(() =>
        // Fallback hanya ke halaman yang sama — tanpa lompatan ke /login.
        caches.match(request).then(
          (cached) =>
            cached ||
            new Response("Anda sedang offline. Periksa koneksi lalu muat ulang.", {
              status: 503,
              headers: { "content-type": "text/plain; charset=utf-8" },
            }),
        ),
      ),
  );
});
