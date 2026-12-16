import type { Metadata, Viewport } from "next";
import { Fredoka, Nunito } from "next/font/google";
import "./globals.css";

const fredoka = Fredoka({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-fredoka",
  display: "swap",
});

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: "catet gak sih? — Pengingat Ringan Anti-Lupa",
  description:
    "Catatan singkat mobile-first untuk bantu ingat fokus sekarang, barang kecil, ceklis sebelum cabut, dan brankas pesan penting.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#E3F1FC",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${fredoka.variable} ${nunito.variable}`}>
      <body className="min-h-dvh bg-gradient-to-b from-[#EAF4FD] via-[#FFFDFB] to-[#FDECF2] font-sans text-[#2A3142] antialiased selection:bg-[#F9C8D9] selection:text-[#2A3142]">
        {children}
      </body>
    </html>
  );
}