import type { Metadata, Viewport } from "next";
import { Inter, Inter_Tight, Space_Mono } from "next/font/google";
import { SwRegister } from "@/components/pwa/sw-register";
import { SmoothScroll } from "@/components/SmoothScroll";
import { Cursor } from "@/components/Cursor";
import { Preloader } from "@/components/Preloader";
import "./globals.css";

// Body: Inter — grotesk netral (samakan abel-portfolio)
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// Display: Inter Tight — judul chunky (samakan abel-portfolio)
const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
  weight: "variable",
});

// Mono: struk, no. transaksi, kode lot/gudang
const spaceMono = Space_Mono({
  variable: "--font-space-mono",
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
      className={`${inter.variable} ${interTight.variable} ${spaceMono.variable} h-full antialiased`}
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