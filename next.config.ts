import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // ERP ini didominasi halaman dinamis (auth + DB per request);
  // PPR/Cache Components tidak memberi keuntungan berarti di sini.
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
