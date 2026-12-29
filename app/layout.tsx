import type { Metadata, Viewport } from "next";
import { Comfortaa, IBM_Plex_Mono } from "next/font/google";
import { SwRegister } from "@/components/pwa/sw-register";
import { SmoothScroll } from "@/components/SmoothScroll";
import { Cursor } from "@/components/Cursor";
import { Preloader } from "@/components/Preloader";
import "./globals.css";

// Display: Comfortaa — geometris membulat (samakan saweria.co)
const comfortaa = Comfortaa({
  variable: "--font-comfortaa",
  subsets: ["latin"],
  weight: "variable",
});

// Body & mono: IBM Plex Mono — mono penuh (samakan saweria.co)
const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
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
  themeColor: "#faae2b",
  // width=device-width & initial-scale=1 sudah bawaan Next; viewport-fit=cover
  // mengaktifkan env(safe-area-inset-*) untuk bottom nav portal di iPhone notch.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${comfortaa.variable} ${plexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-neutral-50 text-neutral-900">
        <SmoothScroll />
        <Cursor />
        <Preloader />
        {children}
        <SwRegister />
      </body>
    </html>
  );
}

