"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/fokus", label: "Fokus" },
  { href: "/ingatan", label: "Ingatan" },
  { href: "/target", label: "Target" },
  { href: "/ceklis", label: "Ceklis" },
  { href: "/brankas", label: "Brankas" },
];

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi utama"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#F5C6D6] bg-white/95 px-2 py-2 shadow-[0_-6px_20px_rgba(244,114,182,0.12)] backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-6 gap-1">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-[42px] flex-col items-center justify-center rounded-2xl px-1 py-1.5 text-[11px] font-bold transition ${
                isActive
                  ? "bg-gradient-to-r from-[#FF8FB7] to-[#7AB8F5] text-white shadow-xs"
                  : "text-[#635660] hover:bg-[#FFF0F6] hover:text-[#2A3142]"
              }`}
            >
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}