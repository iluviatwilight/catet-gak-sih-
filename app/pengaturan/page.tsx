"use client";

import { useEffect, useState } from "react";
import CustomAudioStudio from "@/components/CustomAudioStudio";
import PageHeader from "@/components/PageHeader";
import {
  isSoundEnabled,
  playButtonPop,
  requestBrowserNotification,
  setSoundEnabled,
} from "@/lib/alarmSound";
import { triggerPopup } from "@/lib/feedback";
import { getSavedTheme, setSavedTheme, ThemeMode } from "@/lib/theme";
import { normalizeReminder } from "@/types/catet";

export default function PengaturanPage() {
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [soundOn, setSoundOn] = useState(true);
  const [notifStatus, setNotifStatus] = useState<string>("default");

  useEffect(() => {
    setTheme(getSavedTheme());
    setSoundOn(isSoundEnabled());
    if (typeof window !== "undefined" && "Notification" in window) {
      setNotifStatus(Notification.permission);
    }
  }, []);

  const handleToggleTheme = (nextTheme: ThemeMode) => {
    setTheme(nextTheme);
    setSavedTheme(nextTheme);
    triggerPopup({
      title: nextTheme === "dark" ? "Mode gelap aktif" : "Mode terang aktif",
      tone: nextTheme === "dark" ? "blue" : "pink",
    });
  };

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
    if (next) playButtonPop();
    triggerPopup({
      title: next ? "Suara tombol: ON" : "Suara tombol: OFF",
      tone: next ? "pink" : "blue",
    });
  };

  const handleEnableNotif = async () => {
    const perm = await requestBrowserNotification();
    setNotifStatus(perm);
    triggerPopup({
      title:
        perm === "granted"
          ? "Notifikasi browser aktif"
          : "Izin notifikasi belum aktif",
      tone: perm === "granted" ? "blue" : "pink",
    });
  };

  const handleTestAlarm = () => {
    const sample = normalizeReminder({
      id: "test-settings",
      label: "Berangkat Kuliah / Kampus",
      time: new Date().toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      situation: "Berangkat",
      ringtone: "pastel",
      strictCheck: true,
      voiceAlert: false,
    });
    window.dispatchEvent(
      new CustomEvent("catet:test-alarm", { detail: sample })
    );
  };

  return (
    <main className="mx-auto w-full max-w-2xl px-5 pb-24 pt-6 lg:px-8 lg:pb-12 lg:pt-7">
      <PageHeader
        title="Pengaturan"
        subtitle="Tema, suara tombol, suara alarm sendiri, dan notifikasi"
      />

      <div className="space-y-5">
        <section className="rounded-[26px] border-2 border-[#F8BBD0] bg-white p-5 dark:border-[#3D2B3E] dark:bg-[#1E2132]">
          <h2 className="font-display text-base font-bold text-[#2A3142] dark:text-[#F7F2F9]">
            Tema tampilan
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleToggleTheme("light")}
              className={`rounded-2xl border-2 p-3.5 text-left ${
                theme === "light"
                  ? "border-[#EC4899] bg-[#FFF2F7]"
                  : "border-[#E9DCE3] bg-[#FAF6F8] dark:border-[#33374E] dark:bg-[#262A3E]"
              }`}
            >
              <span className="block font-display text-sm font-bold text-[#2A3142] dark:text-white">
                Mode terang
              </span>
              <span className="text-[11px] text-[#6E5D6A] dark:text-[#B5A9BA]">
                Pastel pink & biru
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleToggleTheme("dark")}
              className={`rounded-2xl border-2 p-3.5 text-left ${
                theme === "dark"
                  ? "border-[#7AB8F5] bg-[#161927] text-white"
                  : "border-[#E9DCE3] bg-[#FAF6F8] dark:border-[#33374E] dark:bg-[#262A3E]"
              }`}
            >
              <span className="block font-display text-sm font-bold text-[#2A3142] dark:text-white">
                Mode gelap
              </span>
              <span className="text-[11px] text-[#6E5D6A] dark:text-[#B5A9BA]">
                Lebih redup malam hari
              </span>
            </button>
          </div>
        </section>

        <section className="rounded-[26px] border-2 border-[#9CCBF4] bg-white p-5 dark:border-[#2B3D56] dark:bg-[#1E2132]">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#2A3142] dark:text-[#F7F2F9]">
                Suara tombol
              </h2>
              <p className="text-xs text-[#6E5D6A] dark:text-[#B5A9BA]">
                Bunyi halus saat klik tombol atau centang
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleSound}
              className={`min-h-[40px] rounded-full px-5 text-xs font-bold text-white ${
                soundOn ? "bg-[#EC4899]" : "bg-[#94A3B8]"
              }`}
            >
              {soundOn ? "ON" : "OFF"}
            </button>
          </div>
        </section>

        <section className="rounded-[26px] border-2 border-[#F8BBD0] bg-white p-5 dark:border-[#3D2B3E] dark:bg-[#1E2132]">
          <h2 className="font-display text-base font-bold text-[#2A3142] dark:text-[#F7F2F9]">
            Rekam atau upload suara alarm sendiri
          </h2>
          <p className="mt-0.5 mb-3 text-xs text-[#6E5D6A] dark:text-[#B5A9BA]">
            Rekam suara langsung atau upload file audio untuk dipilih saat
            memasang alarm.
          </p>
          <CustomAudioStudio />

          <div className="mt-4 flex flex-wrap gap-2 border-t border-[#F3DCE6] pt-4 dark:border-[#3D2B3E]">
            <button
              type="button"
              data-sound="none"
              onClick={handleTestAlarm}
              className="min-h-[38px] rounded-2xl bg-gradient-to-r from-[#FF8FB7] to-[#7AB8F5] px-4 text-xs font-bold text-white"
            >
              Tes alarm
            </button>
            <button
              type="button"
              onClick={handleEnableNotif}
              className="min-h-[38px] rounded-2xl border border-[#B9DCF8] bg-[#EEF7FF] px-4 text-xs font-bold text-[#245482] dark:border-[#2E4460] dark:bg-[#233147] dark:text-[#BAE0FF]"
            >
              {notifStatus === "granted"
                ? "Notifikasi aktif"
                : "Izinkan notifikasi"}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}