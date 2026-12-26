import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Space_Mono } from "next/font/google";
import { SwRegister } from "@/components/pwa/sw-register";
import "./globals.css";

// Display & body: Bricolage Grotesque — grotesk chunky (200–800), neo-brutalis
const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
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
      className={`${bricolage.variable} ${spaceMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-neutral-50 text-neutral-900">
        {children}
        <SwRegister />
      </body>
    </html>
  );
}