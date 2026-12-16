"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { playPastelChime, sendBrowserNotification } from "@/lib/alarmSound";
import {
  DEFAULT_CHECKLISTS,
  DEFAULT_REMINDERS,
  DepartureReminder,
  SituationChecklists,
} from "@/types/catet";

function getTodayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getCurrentHHMM(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export default function ReminderWatcher() {
  const [reminders, setReminders] = useLocalStorage<DepartureReminder[]>(
    "catet:reminders:v1",
    DEFAULT_REMINDERS
  );

  const [checklists] = useLocalStorage<SituationChecklists>(
    "catet:quick-checklist:v1",
    DEFAULT_CHECKLISTS
  );

  const [mounted, setMounted] = useState(false);
  const [ringingReminder, setRingingReminder] =
    useState<DepartureReminder | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    const checkAlarms = () => {
      const nowTime = getCurrentHHMM();
      const todayKey = getTodayKey();

      const due = reminders.find(
        (r) =>
          r.enabled &&
          r.time === nowTime &&
          r.lastTriggeredDate !== todayKey
      );

      if (due) {
        setReminders((prev) =>
          prev.map((item) =>
            item.id === due.id
              ? { ...item, lastTriggeredDate: todayKey }
              : item
          )
        );
        setRingingReminder(due);
        playPastelChime();

        const unchecked = (checklists[due.situation] ?? []).filter(
          (c) => !c.checked
        );
        const bodyText =
          unchecked.length > 0
            ? `Cek ${unchecked.length} barang (${due.situation}): ${unchecked
                .map((u) => u.label)
                .join(", ")}`
            : `Semua barang untuk ${due.situation} sudah aman!`;

        sendBrowserNotification(`Alarm: ${due.label} (${due.time})`, bodyText);
      }
    };

    checkAlarms();
    const timer = window.setInterval(checkAlarms, 5000);
    return () => window.clearInterval(timer);
  }, [reminders, mounted, checklists, setReminders]);

  useEffect(() => {
    const handleManualTest = (e: Event) => {
      const custom = e as CustomEvent<DepartureReminder>;
      if (custom.detail) {
        playPastelChime();
        setRingingReminder(custom.detail);
      }
    };

    window.addEventListener("catet:test-alarm", handleManualTest);
    return () =>
      window.removeEventListener("catet:test-alarm", handleManualTest);
  }, []);

  if (!ringingReminder) return null;

  const relatedItems = checklists[ringingReminder.situation] ?? [];
  const uncheckedItems = relatedItems.filter((item) => !item.checked);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pengingat jadwal berangkat"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A3142]/45 p-4 backdrop-blur-xs"
    >
      <div className="animate-modal-spring w-full max-w-sm overflow-hidden rounded-[28px] border-2 border-[#FF9EC2] bg-white shadow-2xl">
        <div className="bg-gradient-to-r from-[#FF8FB7] via-[#F782B0] to-[#7AB8F5] px-5 py-4 text-white">
          <div className="flex items-center justify-between">
            <span className="rounded-full bg-white/25 px-3 py-0.5 text-xs font-bold tracking-wide">
              PENGINGAT BERANGKAT
            </span>
            <span className="font-display text-lg font-bold">
              {ringingReminder.time}
            </span>
          </div>
          <h2 className="mt-2 font-display text-xl font-bold leading-snug">
            {ringingReminder.label}
          </h2>
        </div>

        <div className="p-5">
          {uncheckedItems.length > 0 ? (
            <div className="rounded-2xl border border-[#F8B8D0] bg-[#FFF2F7] p-3.5">
              <p className="text-xs font-bold text-[#9E2A55]">
                Jangan cabut dulu! Masih ada {uncheckedItems.length} barang
                belum dicek ({ringingReminder.situation}):
              </p>
              <ul className="mt-2 space-y-1 text-xs font-semibold text-[#3B2D38]">
                {uncheckedItems.map((item) => (
                  <li key={item.id} className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#EC4899]" />
                    <span>{item.label}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="rounded-2xl border border-[#B9DCF8] bg-[#EEF7FF] p-3.5 text-xs font-semibold text-[#235280]">
              Semua ceklis untuk <strong>{ringingReminder.situation}</strong>{" "}
              sudah aman dicentang!
            </div>
          )}

          <div className="mt-4 flex flex-col gap-2">
            <Link
              href="/ceklis"
              onClick={() => setRingingReminder(null)}
              className="flex min-h-[44px] items-center justify-center rounded-2xl bg-gradient-to-r from-[#FF8FB7] to-[#F472B6] px-4 text-sm font-bold text-white shadow-sm transition hover:brightness-105"
            >
              Buka Ceklis Barang Sekarang
            </Link>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                data-sound="none"
                onClick={() => playPastelChime()}
                className="min-h-[40px] rounded-2xl border border-[#B9DCF8] bg-[#EEF7FF] px-3 text-xs font-bold text-[#255482] transition hover:bg-[#DCEEFF]"
              >
                Bunyikan Lagi
              </button>

              <button
                type="button"
                onClick={() => setRingingReminder(null)}
                className="min-h-[40px] rounded-2xl border border-[#E5D7DF] bg-[#FAF6F8] px-3 text-xs font-bold text-[#4A3D46] transition hover:bg-[#F2E9EE]"
              >
                Matikan Alarm
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}