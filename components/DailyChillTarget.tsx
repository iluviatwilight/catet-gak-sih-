"use client";

import { useEffect, useState } from "react";
import { triggerPopup } from "@/lib/feedback";
import { DailyTarget } from "@/types/catet";

interface DailyChillTargetProps {
  value: DailyTarget;
  onChange: (next: DailyTarget) => void;
}

function getLocalTodayKey(): string {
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
      if (trimmed) {
        triggerPopup({
          title: "Target Hari Ini Dipasang!",
          message: trimmed,
          tone: "blue",
        });
      }
    }
  };

  const toggleDone = () => {
    if (!value.text.trim()) return;
    const nextDone = !value.done;
    onChange({
      ...value,
      dateKey: getLocalTodayKey(),
      done: nextDone,
    });
    if (nextDone) {
      triggerPopup({
        title: "Target Hari Ini Kelar!",
        message: `Mantap! "${value.text}" berhasil selesai.`,
        tone: "celebrate",
        celebrate: true,
      });
    }
  };

  const toggleLowEnergy = () => {
    const nextLow = !value.lowEnergy;
    onChange({
      ...value,
      lowEnergy: nextLow,
    });
    triggerPopup({
      title: nextLow ? "Mode Hemat Energi ON" : "Mode Normal Aktif",
      message: nextLow
        ? "Santai aja hari ini, cukup 1 hal paling ringan."
        : "Siap jalanin target harianmu.",
      tone: nextLow ? "pink" : "blue",
    });
  };

  return (
    <section
      aria-label="Target santai hari ini"
      className={`animate-soft-enter rounded-[26px] border-2 p-4 shadow-[0_8px_24px_rgba(92,164,234,0.12)] transition-colors ${
        value.lowEnergy
          ? "border-[#F48FB1] bg-gradient-to-br from-[#FFF0F6] to-white"
          : "border-[#9CCBF4] bg-gradient-to-br from-[#EAF5FF] to-white"
      }`}
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-base font-bold text-[#2A3142]">
          Target Santai Hari Ini
        </h2>

        <button
          type="button"
          onClick={toggleLowEnergy}
          aria-pressed={value.lowEnergy}
          className={`min-h-[32px] rounded-full px-3 py-1 text-xs font-bold transition ${
            value.lowEnergy
              ? "bg-[#EC4899] text-white shadow-xs"
              : "bg-[#DCEEFF] text-[#235280] hover:bg-[#C7E3FC]"
          }`}
        >
          {value.lowEnergy ? "Hemat Energi: ON" : "Mode Hemat Energi"}
        </button>
      </div>

      <p className="mb-3 text-xs font-medium text-[#525D75]">
        {value.lowEnergy
          ? "Lagi lowbat? Pasang 1 hal paling ringan hari ini. Selesai syukur, belum juga gak apa-apa."
          : "Cukup 1 target utama biar hari ini terasa jalan tanpa bikin kewalahan."}
      </p>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          data-sound="check"
          onClick={toggleDone}
          disabled={!value.text.trim()}
          aria-label={
            value.done ? "Batalkan selesai target" : "Selesaikan target hari ini"
          }
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 transition disabled:cursor-not-allowed disabled:opacity-40 ${
            value.done
              ? "animate-pop-check border-[#5CA4EA] bg-[#5CA4EA] text-white"
              : "border-[#94C2EC] bg-white text-transparent hover:border-[#EC4899]"
          }`}
        >
          <svg
            viewBox="0 0 20 20"
            className="h-5 w-5 fill-none stroke-current stroke-[2.8]"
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
          className={`min-h-[44px] flex-1 rounded-2xl border-2 bg-white px-3.5 text-sm outline-none transition ${
            value.done
              ? "border-[#B9DCF8] text-[#7A8499] line-through"
              : "border-[#CFE6FA] font-semibold text-[#2A3142] focus:border-[#5CA4EA]"
          }`}
        />
      </div>

      {value.done && value.text.trim() && (
        <p className="mt-2.5 text-xs font-bold text-[#2563EB]">
          Mantap, target hari ini sudah kelar!
        </p>
      )}
    </section>
  );
}