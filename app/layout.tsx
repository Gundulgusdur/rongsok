import type { Metadata, Viewport } from "next";
import { Zilla_Slab, Fraunces, Courier_Prime } from "next/font/google";
import { SwRegister } from "@/components/pwa/sw-register";
import "./globals.css";

// Body: Zilla Slab — slab serif vintage cetak ("retro clean × recycle")
const zillaSlab = Zilla_Slab({
  variable: "--font-zilla-slab",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

// Display: Fraunces axes SOFT+WONK — serif eco 70-an untuk judul
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: "variable",
  axes: ["SOFT", "WONK", "opsz"],
});

// Typewriter: struk, no. transaksi, kode lot/gudang
const courierPrime = Courier_Prime({
  variable: "--font-courier-prime",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "Bank Sampah — ERP",
    template: "%s · Bank Sampah",
  },
  description:
    "ERP Manajemen Bank Sampah & Pengolahan Limbah Plastik — PT. Majestic Buana Group",
};

export const viewport: Viewport = {
  themeColor: "#3D6141",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${zillaSlab.variable} ${fraunces.variable} ${courierPrime.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-neutral-50 text-neutral-900">
        {children}
        <SwRegister />
      </body>
    </html>
  );
}