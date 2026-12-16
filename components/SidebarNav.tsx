"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { isSoundEnabled, setSoundEnabled } from "@/lib/alarmSound";
import { triggerPopup } from "@/lib/feedback";

const MENU_ITEMS = [
  { href: "/", label: "Dashboard" },
  { href: "/fokus", label: "Jangkar Fokus" },
  { href: "/ingatan", label: "Titip Ingatan" },
  { href: "/target", label: "Target Santai" },
  { href: "/ceklis", label: "Cek Sebelum Cabut" },
  { href: "/brankas", label: "Brankas Anti-Kelelep" },
];

export default function SidebarNav() {
  const pathname = usePathname();
  const [soundOn, setSoundOn] = useState(true);

  useEffect(() => {
    setSoundOn(isSoundEnabled());
    const syncSound = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      if (typeof custom.detail === "boolean") {
        setSoundOn(custom.detail);
      }
    };
    window.addEventListener("catet:sound-setting", syncSound);
    return () => window.removeEventListener("catet:sound-setting", syncSound);
  }, []);

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
    triggerPopup({
      title: next ? "Suara Tombol Aktif" : "Suara Tombol Dimatikan",
      message: next
        ? "Efek suara lucu aktif setiap kamu menekan tombol."
        : "Mode senyap aktif.",
      tone: next ? "pink" : "blue",
    });
  };

  return (
    <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-[#F5D0DF] bg-white/95 p-5 lg:flex">
      <div>
        <Link href="/" className="mb-7 flex items-center gap-2.5 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF8FB7] to-[#7AB8F5] font-display text-lg font-bold text-white shadow-sm">
            C?
          </div>
          <div>
            <span className="block font-display text-lg font-bold leading-none text-[#2A3142]">
              catet gak sih<span className="text-[#EC4899]">?</span>
            </span>
            <span className="text-[11px] font-semibold text-[#8B7282]">
              Anti-Lupa & Anti-Mager
            </span>
          </div>
        </Link>

        <nav aria-label="Menu samping" className="space-y-1.5">
          {MENU_ITEMS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-[44px] items-center justify-between rounded-full px-4 py-2.5 text-sm font-bold transition ${
                  active
                    ? "bg-gradient-to-r from-[#FF92B9] via-[#F77FB0] to-[#F472B6] text-white shadow-[0_6px_16px_rgba(244,114,182,0.35)]"
                    : "text-[#584B54] hover:bg-[#FFF0F6] hover:text-[#2A3142]"
                }`}
              >
                <span>{item.label}</span>
                {active && (
                  <span className="h-2 w-2 rounded-full bg-white/90" />
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-3">
        <button
          type="button"
          onClick={handleToggleSound}
          className={`flex min-h-[42px] w-full items-center justify-between rounded-2xl border px-3.5 py-2 text-xs font-bold transition ${
            soundOn
              ? "border-[#F8BBD0] bg-[#FFF4F9] text-[#B82E62]"
              : "border-[#DCEBF9] bg-[#F3F8FD] text-[#5C667E]"
          }`}
        >
          <span>Suara Tombol</span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white ${
              soundOn ? "bg-[#EC4899]" : "bg-[#94A3B8]"
            }`}
          >
            {soundOn ? "ON" : "OFF"}
          </span>
        </button>

        <div className="rounded-3xl border border-[#B9DCF8] bg-gradient-to-br from-[#EEF7FF] to-[#FFF2F7] p-4">
          <p className="font-display text-xs font-bold text-[#2A3142]">
            Mode Lokal Aktif
          </p>
          <p className="mt-1 text-[11px] leading-relaxed text-[#5C667E]">
            Semua catatan, ceklis, dan alarm tersimpan aman langsung di
            perangkatmu.
          </p>
        </div>
      </div>
    </aside>
  );
}