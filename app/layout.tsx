import type { Metadata, Viewport } from "next";
import { Fredoka, Nunito } from "next/font/google";
import BottomNav from "@/components/BottomNav";
import InteractiveFeedback from "@/components/InteractiveFeedback";
import ReminderWatcher from "@/components/ReminderWatcher";
import SidebarNav from "@/components/SidebarNav";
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
  title: "catet gak sih? — Dashboard Pengingat Anti-Lupa",
  description:
    "Catatan singkat mobile-first dengan alarm berangkat, jangkar fokus, titip ingatan cepat, ceklis sebelum cabut, dan brankas pesan penting.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FF8FB7",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${fredoka.variable} ${nunito.variable}`}>
      <body className="relative min-h-dvh overflow-x-hidden bg-gradient-to-br from-[#FCEEF5] via-[#F7F3FB] to-[#E9F3FE] font-sans text-[#2A3142] antialiased selection:bg-[#FF8FB7] selection:text-white">
        <div
          aria-hidden="true"
          className="animate-float-slow pointer-events-none fixed -left-16 top-16 -z-10 h-56 w-56 rounded-full bg-[#FF8FB7]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="animate-float-slow pointer-events-none fixed -right-16 bottom-20 -z-10 h-64 w-64 rounded-full bg-[#7AB8F5]/25 blur-3xl"
        />

        <div className="mx-auto flex min-h-dvh max-w-7xl">
          <SidebarNav />
          <div className="min-w-0 flex-1">{children}</div>
        </div>
        <BottomNav />
        <ReminderWatcher />
        <InteractiveFeedback />
      </body>
    </html>
  );
}