"use client";

import { useEffect, useRef, useState } from "react";
import {
  playButtonPop,
  playCelebrationFanfare,
  playCheckChime,
  playDeleteSwipe,
  playSaveSuccess,
} from "@/lib/alarmSound";
import { PopupPayload } from "@/lib/feedback";

interface ActiveToast extends PopupPayload {
  id: number;
}

export default function InteractiveFeedback() {
  const [toast, setToast] = useState<ActiveToast | null>(null);
  const [celebration, setCelebration] = useState<ActiveToast | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const interactive = target.closest("button, a, [role='button']");
      if (!interactive) return;

      if (
        interactive instanceof HTMLButtonElement &&
        interactive.disabled
      ) {
        return;
      }

      const soundType = interactive.getAttribute("data-sound");
      if (soundType === "none") return;
      if (soundType === "check") {
        playCheckChime();
      } else if (soundType === "save") {
        playSaveSuccess();
      } else if (soundType === "delete") {
        playDeleteSwipe();
      } else {
        playButtonPop();
      }
    };

    document.addEventListener("click", handleGlobalClick, true);
    return () => document.removeEventListener("click", handleGlobalClick, true);
  }, []);

  useEffect(() => {
    const handlePopupEvent = (e: Event) => {
      const custom = e as CustomEvent<PopupPayload>;
      const detail = custom.detail;
      if (!detail) return;

      const item: ActiveToast = {
        ...detail,
        id: Date.now() + Math.random(),
      };

      if (detail.celebrate) {
        playCelebrationFanfare();
        setCelebration(item);
        return;
      }

      setToast(item);
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
      }, 2400);
    };

    window.addEventListener("catet:popup", handlePopupEvent);
    return () => {
      window.removeEventListener("catet:popup", handlePopupEvent);
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  return (
    <>
      {toast && (
        <div
          key={toast.id}
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4"
        >
          <div
            className={`animate-toast-pop pointer-events-auto flex max-w-sm items-center gap-3 rounded-3xl border-2 bg-white/95 px-4 py-3 shadow-[0_14px_30px_rgba(236,72,153,0.22)] backdrop-blur-md ${
              toast.tone === "blue"
                ? "border-[#7AB8F5]"
                : "border-[#FF8FB7]"
            }`}
          >
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl text-sm font-bold text-white shadow-xs ${
                toast.tone === "blue"
                  ? "bg-gradient-to-br from-[#60A5FA] to-[#3B82F6]"
                  : "bg-gradient-to-br from-[#FF8FB7] to-[#EC4899]"
              }`}
            >
              ✓
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-sm font-bold leading-tight text-[#2A3142]">
                {toast.title}
              </p>
              {toast.message && (
                <p className="mt-0.5 line-clamp-2 text-xs font-medium text-[#635660]">
                  {toast.message}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Tutup notifikasi"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-[#8E7D87] hover:bg-[#FDE4EC] hover:text-[#BE185D]"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {celebration && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={celebration.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A3142]/45 p-4 backdrop-blur-xs"
        >
          <div className="animate-modal-spring relative w-full max-w-xs overflow-hidden rounded-[30px] border-2 border-[#FF9EC2] bg-white p-6 text-center shadow-2xl">
            <span className="animate-sparkle-1 pointer-events-none absolute left-6 top-5 h-3 w-3 rounded-full bg-[#FF8FB7]" />
            <span className="animate-sparkle-2 pointer-events-none absolute right-7 top-7 h-2.5 w-2.5 rounded-full bg-[#60A5FA]" />
            <span className="animate-sparkle-3 pointer-events-none absolute left-10 bottom-16 h-2.5 w-2.5 rounded-full bg-[#FBBF24]" />
            <span className="animate-sparkle-1 pointer-events-none absolute right-8 bottom-20 h-3 w-3 rounded-full bg-[#C084FC]" />

            <div className="animate-pop-check mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-[#FF8FB7] via-[#F472B6] to-[#7AB8F5] font-display text-2xl font-bold text-white shadow-lg">
              ★
            </div>

            <h2 className="font-display text-xl font-bold text-[#2A3142]">
              {celebration.title}
            </h2>

            {celebration.message && (
              <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#635660]">
                {celebration.message}
              </p>
            )}

            <button
              type="button"
              onClick={() => setCelebration(null)}
              className="mt-5 min-h-[44px] w-full rounded-2xl bg-gradient-to-r from-[#FF8FB7] to-[#7AB8F5] px-5 text-sm font-bold text-white shadow-md transition hover:brightness-105"
            >
              Mantap, Lanjut!
            </button>
          </div>
        </div>
      )}
    </>
  );
}