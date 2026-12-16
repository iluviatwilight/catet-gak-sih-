"use client";

import Link from "next/link";

interface PageHeaderProps {
  title: string;
  subtitle: string;
}

export default function PageHeader({ title, subtitle }: PageHeaderProps) {
  return (
    <header className="mb-5 flex items-center gap-3 rounded-3xl border border-[#F8BBD0] bg-white/90 p-3.5 shadow-[0_6px_20px_rgba(244,114,182,0.08)]">
      <Link
        href="/"
        aria-label="Kembali ke Dashboard"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF8FB7] to-[#7AB8F5] text-white shadow-xs transition hover:brightness-105"
      >
        <svg
          viewBox="0 0 20 20"
          className="h-5 w-5 fill-none stroke-current stroke-[2.4]"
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
        <p className="truncate text-xs font-medium text-[#6B5A67]">
          {subtitle}
        </p>
      </div>
    </header>
  );
}