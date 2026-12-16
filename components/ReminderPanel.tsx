"use client";

import { FormEvent, useEffect, useState } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { requestBrowserNotification } from "@/lib/alarmSound";
import { triggerPopup } from "@/lib/feedback";
import {
  DEFAULT_REMINDERS,
  DepartureReminder,
  SituationKey,
} from "@/types/catet";

const SITUATIONS: SituationKey[] = ["Keluar Rumah", "Berangkat", "Mau Tidur"];

function createId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function ReminderPanel() {
  const [reminders, setReminders] = useLocalStorage<DepartureReminder[]>(
    "catet:reminders:v1",
    DEFAULT_REMINDERS
  );

  const [label, setLabel] = useState("");
  const [time, setTime] = useState("07:30");
  const [situation, setSituation] = useState<SituationKey>("Berangkat");
  const [notifStatus, setNotifStatus] = useState<string>("default");

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setNotifStatus(Notification.permission);
    }
  }, []);

  const handleEnableNotif = async () => {
    const perm = await requestBrowserNotification();
    setNotifStatus(perm);
    triggerPopup({
      title:
        perm === "granted"
          ? "Notifikasi Browser Aktif!"
          : "Izin Notifikasi Belum Aktif",
      tone: perm === "granted" ? "blue" : "pink",
    });
  };

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = label.trim() || `Pengingat ${situation}`;
    setReminders((prev) => [
      {
        id: createId(),
        label: cleaned,
        time,
        situation,
        enabled: true,
        lastTriggeredDate: null,
      },
      ...prev,
    ]);
    triggerPopup({
      title: `Alarm ${time} Dipasang!`,
      message: `${cleaned} (${situation})`,
      tone: "pink",
    });
    setLabel("");
  };

  const toggleReminder = (id: string) => {
    const found = reminders.find((r) => r.id === id);
    setReminders((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, enabled: !item.enabled, lastTriggeredDate: null }
          : item
      )
    );
    if (found) {
      triggerPopup({
        title: !found.enabled
          ? `Alarm ${found.time} Aktif`
          : `Alarm ${found.time} Dimatikan`,
        message: found.label,
        tone: !found.enabled ? "pink" : "blue",
      });
    }
  };

  const deleteReminder = (id: string) => {
    setReminders((prev) => prev.filter((item) => item.id !== id));
    triggerPopup({
      title: "Alarm Dihapus",
      tone: "pink",
    });
  };

  const triggerTestAlarm = (item?: DepartureReminder) => {
    const sample: DepartureReminder = item ?? {
      id: "test",
      label: "Waktunya Berangkat!",
      time: "Sekarang",
      situation: "Berangkat",
      enabled: true,
      lastTriggeredDate: null,
    };
    window.dispatchEvent(
      new CustomEvent("catet:test-alarm", { detail: sample })
    );
  };

  return (
    <section
      aria-label="Alarm dan pengingat berangkat"
      className="animate-soft-enter rounded-[26px] border-2 border-[#F8BBD0] bg-white p-4 shadow-[0_8px_24px_rgba(244,114,182,0.12)]"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold text-[#2A3142]">
            Alarm & Pengingat Cabut
          </h2>
          <p className="text-xs text-[#6B5A67]">
            Bunyi lonceng + cek barang otomatis pas jam berangkat
          </p>
        </div>

        <button
          type="button"
          data-sound="none"
          onClick={() => triggerTestAlarm(reminders[0])}
          className="min-h-[34px] rounded-full bg-gradient-to-r from-[#FF8FB7] to-[#F472B6] px-3.5 py-1 text-xs font-bold text-white shadow-xs transition hover:brightness-105"
        >
          Tes Alarm
        </button>
      </div>

      {notifStatus !== "granted" && (
        <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-[#B9DCF8] bg-[#EEF7FF] px-3 py-2 text-xs text-[#235280]">
          <span>Aktifkan notifikasi popup browser biar makin kedengeran</span>
          <button
            type="button"
            onClick={handleEnableNotif}
            className="shrink-0 rounded-xl bg-[#5CA4EA] px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-[#4692DF]"
          >
            Izinkan
          </button>
        </div>
      )}

      <form
        onSubmit={handleAdd}
        className="mb-3.5 space-y-2 rounded-2xl border border-[#FAD2E1] bg-[#FFF6FA] p-3"
      >
        <div className="flex gap-2">
          <input
            type="time"
            value={time}
            onChange={(e) => setTime(e.target.value)}
            required
            className="min-h-[42px] w-[112px] shrink-0 rounded-xl border border-[#F3B5CC] bg-white px-2.5 text-sm font-bold text-[#2A3142] outline-none focus:border-[#EC4899]"
          />
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Misal: Berangkat kuliah pagi..."
            className="min-h-[42px] flex-1 rounded-xl border border-[#F3B5CC] bg-white px-3 text-sm text-[#2A3142] placeholder-[#9B8592] outline-none focus:border-[#EC4899]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[#7A6271]">
              Ceklis:
            </span>
            {SITUATIONS.map((sit) => (
              <button
                key={sit}
                type="button"
                onClick={() => setSituation(sit)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                  situation === sit
                    ? "bg-[#5CA4EA] text-white"
                    : "bg-white text-[#5C667E] hover:bg-[#E3F1FC]"
                }`}
              >
                {sit}
              </button>
            ))}
          </div>

          <button
            type="submit"
            data-sound="save"
            className="min-h-[36px] rounded-xl bg-[#2A3142] px-3.5 text-xs font-bold text-white transition hover:bg-[#1E2433]"
          >
            + Tambah Alarm
          </button>
        </div>
      </form>

      <div className="space-y-2">
        {reminders.map((item) => (
          <div
            key={item.id}
            className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 transition ${
              item.enabled
                ? "border-[#F8BBD0] bg-gradient-to-r from-[#FFF5F9] to-[#F4F9FF]"
                : "border-[#ECE6EA] bg-[#FAF8F9] opacity-65"
            }`}
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="font-display text-base font-bold text-[#D93875]">
                  {item.time}
                </span>
                <span className="rounded-full bg-[#DCEEFF] px-2 py-0.5 text-[10px] font-bold text-[#245482]">
                  {item.situation}
                </span>
              </div>
              <p className="truncate text-xs font-semibold text-[#2A3142]">
                {item.label}
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-sound="check"
                onClick={() => toggleReminder(item.id)}
                aria-pressed={item.enabled}
                className={`min-h-[32px] rounded-full px-3 text-[11px] font-bold transition ${
                  item.enabled
                    ? "bg-[#EC4899] text-white"
                    : "bg-[#E5DCE1] text-[#5F545B]"
                }`}
              >
                {item.enabled ? "ON" : "OFF"}
              </button>

              <button
                type="button"
                data-sound="delete"
                onClick={() => deleteReminder(item.id)}
                aria-label="Hapus alarm"
                className="flex h-8 w-8 items-center justify-center rounded-xl text-[#8E7D87] transition hover:bg-[#FDE4EC] hover:text-[#BE185D]"
              >
                <svg
                  viewBox="0 0 20 20"
                  className="h-4 w-4 fill-none stroke-current stroke-[2]"
                >
                  <path
                    d="M6 6l8 8M14 6l-8 8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}