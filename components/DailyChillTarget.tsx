"use client";

import { useEffect, useState } from "react";
import { DailyTarget } from "@/types/catet";

interface DailyChillTargetProps {
  value: DailyTarget;
  onChange: (next: DailyTarget) => void;
}

export function getLocalTodayKey(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export default function DailyChillTarget({
  value,
  onChange,
}: DailyChillTargetProps) {
  const [draft, setDraft] = useState(value.text);

  useEffect(() => {
    setDraft(value.text);
  }, [value.text]);

  useEffect(() => {
    const syncDayChange = () => {
      const todayKey = getLocalTodayKey();
      if (value.dateKey !== todayKey) {
        onChange({
          dateKey: todayKey,
          text: "",
          done: false,
          lowEnergy: value.lowEnergy,
        });
      }
    };

    syncDayChange();

    const intervalId = window.setInterval(syncDayChange, 60_000);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        syncDayChange();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [value.dateKey, value.lowEnergy, onChange]);

  const handleSaveText = () => {
    const trimmed = draft.trim();
    if (trimmed !== value.text) {
      onChange({
        ...value,
        dateKey: getLocalTodayKey(),
        text: trimmed,
        done: trimmed ? value.done : false,
      });
    }
  };

  const toggleDone = () => {
    if (!value.text.trim()) return;
    onChange({
      ...value,
      dateKey: getLocalTodayKey(),
      done: !value.done,
    });
  };

  const toggleLowEnergy = () => {
    onChange({
      ...value,
      lowEnergy: !value.lowEnergy,
    });
  };

  return (
    <section
      aria-label="Target santai hari ini"
      className={`animate-soft-enter rounded-3xl border p-4 shadow-sm transition-colors ${
        value.lowEnergy
          ? "border-[#F3BFD1] bg-[#FFF5F8]"
          : "border-[#C7E2FA] bg-[#F4F9FE]"
      }`}
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-base font-semibold text-[#2A3142]">
          Target Santai Hari Ini
        </h2>

        <button
          type="button"
          onClick={toggleLowEnergy}
          aria-pressed={value.lowEnergy}
          className={`min-h-[32px] rounded-full border px-3 py-1 text-xs font-semibold transition active:scale-95 ${
            value.lowEnergy
              ? "border-[#EE9EB9] bg-[#FDE4EC] text-[#9A3256]"
              : "border-[#B9DCF8] bg-white text-[#46536E] hover:bg-[#E3F1FC]"
          }`}
        >
          {value.lowEnergy ? "Mode Hemat Energi: ON" : "Mode Hemat Energi"}
        </button>
      </div>

      <p className="mb-3 text-xs text-[#5C667E]">
        {value.lowEnergy
          ? "Lagi lowbat? Cukup pasang 1 hal paling ringan hari ini. Selesai syukur, belum juga gak apa-apa."
          : "Cukup 1 target utama biar hari ini terasa jalan tanpa bikin kewalahan."}
      </p>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={toggleDone}
          disabled={!value.text.trim()}
          aria-label={
            value.done ? "Batalkan selesai target" : "Selesaikan target hari ini"
          }
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border transition active:scale-90 disabled:cursor-not-allowed disabled:opacity-40 ${
            value.done
              ? "animate-pop-check border-[#7EC1F3] bg-[#BDE0FC] text-[#2A3142]"
              : "border-[#B9C9DC] bg-white text-transparent hover:border-[#8BC2F0]"
          }`}
        >
          <svg
            viewBox="0 0 20 20"
            className="h-5 w-5 fill-none stroke-current stroke-[2.5]"
          >
            <path
              d="M4.5 10.5L8.2 14L15.5 6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={handleSaveText}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.currentTarget.blur();
            }
          }}
          placeholder={
            value.lowEnergy
              ? "Misal: Mandi & minum air putih yang cukup"
              : "Misal: Cicil 1 bagian tugas kuliah"
          }
          className={`min-h-[44px] flex-1 rounded-2xl border bg-white px-3.5 text-sm outline-none transition ${
            value.done
              ? "border-[#CFE7FA] text-[#7A8499] line-through"
              : "border-[#D5E4F2] font-medium text-[#2A3142] focus:border-[#94C9F5] focus:ring-2 focus:ring-[#E3F1FC]"
          }`}
        />
      </div>

      {value.done && value.text.trim() && (
        <p className="mt-2.5 text-xs font-semibold text-[#3C6E9C]">
          Mantap, target hari ini sudah kelar!
        </p>
      )}
    </section>
  );
}