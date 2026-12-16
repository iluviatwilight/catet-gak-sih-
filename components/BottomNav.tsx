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
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#E6DCE3] bg-white/90 px-2 py-2 backdrop-blur-md"
    >
      <div className="mx-auto grid max-w-md grid-cols-6 gap-1">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-[42px] flex-col items-center justify-center rounded-xl px-1 py-1.5 text-[11px] font-bold transition active:scale-95 ${
                isActive
                  ? "bg-gradient-to-r from-[#CFE7FA] to-[#FDE4EC] text-[#2A3142] shadow-2xs"
                  : "text-[#6D768C] hover:bg-[#F6F9FC] hover:text-[#2A3142]"
              }`}
            >
              <span>{item.label}</span>
              <span
                className={`mt-1 h-1 w-4 rounded-full transition-opacity ${
                  isActive ? "bg-[#E66C96] opacity-100" : "opacity-0"
                }`}
              />
            </Link>
          );
        })}
      </div>
    </nav>
  );
}