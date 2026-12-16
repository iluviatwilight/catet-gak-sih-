"use client";

import Link from "next/link";

interface PageHeaderProps {
  title: string;
  subtitle: string;
}

export default function PageHeader({ title, subtitle }: PageHeaderProps) {
  return (
    <header className="mb-5 flex items-center gap-3">
      <Link
        href="/"
        aria-label="Kembali ke Dashboard"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#C7E2FA] bg-white/90 text-[#2A3142] shadow-2xs transition hover:bg-[#E3F1FC] active:scale-95"
      >
        <svg
          viewBox="0 0 20 20"
          className="h-5 w-5 fill-none stroke-current stroke-[2.2]"
        >
          <path
            d="M12.5 5L7.5 10L12.5 15"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </Link>

      <div className="min-w-0 flex-1">
        <h1 className="font-display truncate text-xl font-bold text-[#2A3142]">
          {title}
        </h1>
        <p className="truncate text-xs text-[#636E88]">{subtitle}</p>
      </div>
    </header>
  );
}