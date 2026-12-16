"use client";

import { FormEvent, useEffect, useState } from "react";
import CustomAudioStudio from "@/components/CustomAudioStudio";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import {
  getCustomAlarmAudios,
  playAlarmMelody,
  requestBrowserNotification,
} from "@/lib/alarmSound";
import { triggerPopup } from "@/lib/feedback";
import {
  CustomAlarmAudio,
  DEFAULT_REMINDERS,
  DepartureReminder,
  normalizeReminder,
  RingtoneId,
  SituationKey,
} from "@/types/catet";

const SITUATIONS: SituationKey[] = ["Keluar Rumah", "Berangkat", "Mau Tidur"];

const DAY_LABELS = [
  { value: 1, short: "Sen" },
  { value: 2, short: "Sel" },
  { value: 3, short: "Rab" },
  { value: 4, short: "Kam" },
  { value: 5, short: "Jum" },
  { value: 6, short: "Sab" },
  { value: 0, short: "Min" },
];

const BUILTIN_RINGTONES: { value: string; label: string }[] = [
  { value: "pastel", label: "Pastel" },
  { value: "calm", label: "Calm" },
  { value: "warm", label: "Warm" },
];

const PRE_ALERT_OPTIONS = [
  { value: 0, label: "Pas jamnya" },
  { value: 5, label: "5 mnt sblm" },
  { value: 10, label: "10 mnt sblm" },
  { value: 15, label: "15 mnt sblm" },
];

function createId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatFutureHHMM(minutesFromNow: number): string {
  const target = new Date(Date.now() + minutesFromNow * 60_000);
  const hh = String(target.getHours()).padStart(2, "0");
  const mm = String(target.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function getCountdownInfo(
  rem: DepartureReminder,
  now: Date
): { text: string; progressPct: number } {
  const activeTime = rem.snoozeTargetTime || rem.time;
  const [hStr, mStr] = activeTime.split(":");
  const targetH = Number(hStr) || 0;
  const targetM = Number(mStr) || 0;

  let candidate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    targetH,
    targetM,
    0,
    0
  );

  if (candidate.getTime() <= now.getTime()) {
    candidate = new Date(candidate.getTime() + 24 * 3600_000);
  }

  if (rem.days && rem.days.length > 0 && !rem.snoozeTargetTime) {
    for (let i = 0; i < 7; i++) {
      if (rem.days.includes(candidate.getDay())) break;
      candidate = new Date(candidate.getTime() + 24 * 3600_000);
    }
  }

  const diffSec = Math.max(
    0,
    Math.floor((candidate.getTime() - now.getTime()) / 1000)
  );
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;

  let text = "";
  if (days > 0) text = `${days} hari ${hours} jam lagi`;
  else if (hours > 0) text = `${hours} jam ${mins} mnt lagi`;
  else if (mins > 0) text = `${mins} mnt ${secs} dtk lagi`;
  else text = `${secs} detik lagi`;

  const windowSec = 12 * 3600;
  const clamped = Math.min(windowSec, diffSec);
  const progressPct = Math.max(
    6,
    Math.min(100, Math.round(((windowSec - clamped) / windowSec) * 100))
  );

  return { text, progressPct };
}

function formatDaysSummary(days: number[]): string {
  if (!days || days.length === 0) return "Sekali jalan";
  if (days.length === 7) return "Tiap hari";
  const sorted = [...days].sort();
  if (
    sorted.length === 5 &&
    sorted.every((d, idx) => d === [1, 2, 3, 4, 5][idx])
  ) {
    return "Sen–Jum";
  }
  if (sorted.length === 2 && sorted[0] === 0 && sorted[1] === 6) {
    return "Akhir pekan";
  }
  return DAY_LABELS.filter((d) => days.includes(d.value))
    .map((d) => d.short)
    .join(", ");
}

export default function ReminderPanel() {
  const [rawReminders, setReminders] = useLocalStorage<DepartureReminder[]>(
    "catet:reminders:v1",
    DEFAULT_REMINDERS
  );

  const reminders = rawReminders.map((r) => normalizeReminder(r));

  const [isFormOpen, setIsFormOpen] = useState(true);
  const [showAudioCreator, setShowAudioCreator] = useState(false);
  const [customAudios, setCustomAudios] = useState<CustomAlarmAudio[]>([]);

  const [label, setLabel] = useState("");
  const [time, setTime] = useState("07:15");
  const [situation, setSituation] = useState<SituationKey>("Berangkat");
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [preAlertMinutes, setPreAlertMinutes] = useState<number>(0);
  const [ringtone, setRingtone] = useState<RingtoneId>("pastel");
  const [note, setNote] = useState("");
  const [strictCheck, setStrictCheck] = useState(true);
  const [voiceAlert, setVoiceAlert] = useState(false);

  const [notifStatus, setNotifStatus] = useState<string>("default");
  const [nowDate, setNowDate] = useState<Date | null>(null);

  useEffect(() => {
    setCustomAudios(getCustomAlarmAudios());
    const syncCustom = () => setCustomAudios(getCustomAlarmAudios());
    window.addEventListener("catet:custom-audio-updated", syncCustom);

    if (typeof window !== "undefined" && "Notification" in window) {
      setNotifStatus(Notification.permission);
    }

    setNowDate(new Date());
    const timer = window.setInterval(() => {
      setNowDate(new Date());
    }, 1000);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("catet:custom-audio-updated", syncCustom);
    };
  }, []);

  const syncWatcher = () => {
    window.setTimeout(() => {
      window.dispatchEvent(new Event("catet:reminders-updated"));
    }, 50);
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

  const createQuickPreset = (
    presetLabel: string,
    targetTime: string,
    presetSituation: SituationKey,
    presetDays: number[],
    presetPreAlert: number
  ) => {
    const newItem: DepartureReminder = {
      id: createId(),
      label: presetLabel,
      time: targetTime,
      situation: presetSituation,
      enabled: true,
      lastTriggeredDate: null,
      days: presetDays,
      preAlertMinutes: presetPreAlert,
      lastPreAlertDate: null,
      ringtone: "pastel",
      note: "",
      strictCheck: true,
      voiceAlert: false,
      snoozeTargetTime: null,
    };

    setReminders((prev) => [newItem, ...prev.map((p) => normalizeReminder(p))]);
    syncWatcher();
    triggerPopup({
      title: `Alarm ${targetTime} aktif`,
      message: presetLabel,
      tone: "pink",
    });
  };

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = label.trim() || `Pengingat ${situation}`;
    const newItem: DepartureReminder = {
      id: createId(),
      label: cleaned,
      time,
      situation,
      enabled: true,
      lastTriggeredDate: null,
      days: selectedDays,
      preAlertMinutes,
      lastPreAlertDate: null,
      ringtone,
      note: note.trim(),
      strictCheck,
      voiceAlert,
      snoozeTargetTime: null,
    };

    setReminders((prev) => [newItem, ...prev.map((p) => normalizeReminder(p))]);
    syncWatcher();
    triggerPopup({
      title: `Alarm ${time} dipasang`,
      message: cleaned,
      tone: "pink",
    });
    setLabel("");
    setNote("");
  };

  const toggleDay = (dayVal: number) => {
    setSelectedDays((prev) =>
      prev.includes(dayVal)
        ? prev.filter((d) => d !== dayVal)
        : [...prev, dayVal]
    );
  };

  const toggleReminder = (id: string) => {
    const found = reminders.find((r) => r.id === id);
    setReminders((prev) =>
      prev.map((raw) => {
        const item = normalizeReminder(raw);
        return item.id === id
          ? {
              ...item,
              enabled: !item.enabled,
              lastTriggeredDate: null,
              lastPreAlertDate: null,
              snoozeTargetTime: null,
            }
          : item;
      })
    );
    syncWatcher();
    if (found) {
      triggerPopup({
        title: !found.enabled
          ? `Alarm ${found.time} aktif`
          : `Alarm ${found.time} dimatikan`,
        message: found.label,
        tone: !found.enabled ? "pink" : "blue",
      });
    }
  };

  const deleteReminder = (id: string) => {
    setReminders((prev) => prev.filter((item) => item.id !== id));
    syncWatcher();
    triggerPopup({
      title: "Alarm dihapus",
      tone: "pink",
    });
  };

  const triggerTestAlarm = (item?: DepartureReminder) => {
    const sample: DepartureReminder = item
      ? normalizeReminder(item)
      : normalizeReminder({
          id: "test",
          label: "Berangkat Kuliah / Kampus",
          time: nowDate
            ? nowDate.toLocaleTimeString("id-ID", {
                hour: "2-digit",
                minute: "2-digit",
              })
            : "07:15",
          situation: "Berangkat",
          ringtone,
          note: note.trim(),
          strictCheck,
          voiceAlert,
        });

    window.dispatchEvent(
      new CustomEvent("catet:test-alarm", { detail: sample })
    );
  };

  const liveClockString = nowDate
    ? nowDate.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "";

  const allRingtoneChoices: { value: string; label: string }[] = [
    ...BUILTIN_RINGTONES,
    ...customAudios.map((c) => ({
      value: `custom:${c.id}`,
      label: c.name,
    })),
  ];

  return (
    <section
      aria-label="Pengingat berangkat dan alarm"
      className="animate-soft-enter rounded-[28px] border-2 border-[#F8BBD0] bg-white p-5 shadow-[0_10px_28px_rgba(244,114,182,0.12)] dark:border-[#3D2B3E] dark:bg-[#1E2132]"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-base font-bold text-[#2A3142] dark:text-[#F7F2F9]">
              Pengingat berangkat
            </h2>
            {liveClockString && (
              <span className="rounded-full bg-[#FDE4EC] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#B82E62] dark:bg-[#342336] dark:text-[#FF9EC2]">
                {liveClockString}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-[#6B5A67] dark:text-[#B5A9BA]">
            Bunyi sesuai jam, hitung mundur, dan bisa pakai suara rekaman/upload
            sendiri.
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-sound="none"
            onClick={() => triggerTestAlarm(reminders[0])}
            className="min-h-[34px] rounded-full bg-gradient-to-r from-[#FF8FB7] to-[#F472B6] px-3.5 py-1 text-xs font-bold text-white"
          >
            Tes alarm
          </button>

          <button
            type="button"
            onClick={() => setIsFormOpen((v) => !v)}
            className="min-h-[34px] rounded-full border border-[#F5C6D6] bg-[#FFF5F9] px-3 py-1 text-xs font-bold text-[#B82E62] dark:border-[#4A3046] dark:bg-[#2B2031] dark:text-[#FF9EC2]"
          >
            {isFormOpen ? "Tutup form" : "+ Baru"}
          </button>
        </div>
      </div>

      <div className="mb-4 flex flex-wrap gap-1.5">
        <button
          type="button"
          data-sound="save"
          onClick={() =>
            createQuickPreset(
              "Tes 1 menit",
              formatFutureHHMM(1),
              "Keluar Rumah",
              [],
              0
            )
          }
          className="rounded-full border border-[#F8BBD0] bg-[#FFF0F6] px-3 py-1 text-[11px] font-bold text-[#B82E62] dark:border-[#4A3046] dark:bg-[#342336] dark:text-[#FF9EC2]"
        >
          +1 menit
        </button>

        <button
          type="button"
          data-sound="save"
          onClick={() =>
            createQuickPreset(
              "Istirahat 15 menit",
              formatFutureHHMM(15),
              "Keluar Rumah",
              [],
              0
            )
          }
          className="rounded-full border border-[#B9DCF8] bg-[#EEF7FF] px-3 py-1 text-[11px] font-bold text-[#245482] dark:border-[#2E4460] dark:bg-[#233147] dark:text-[#BAE0FF]"
        >
          +15 menit
        </button>

        <button
          type="button"
          data-sound="save"
          onClick={() =>
            createQuickPreset(
              "Berangkat pagi",
              "07:15",
              "Berangkat",
              [1, 2, 3, 4, 5],
              10
            )
          }
          className="rounded-full border border-[#F8BBD0] bg-[#FFF0F6] px-3 py-1 text-[11px] font-bold text-[#B82E62] dark:border-[#4A3046] dark:bg-[#342336] dark:text-[#FF9EC2]"
        >
          07:15 pagi
        </button>
      </div>

      {notifStatus !== "granted" && (
        <div className="mb-4 flex items-center justify-between gap-2 rounded-2xl border border-[#B9DCF8] bg-[#EEF7FF] px-3.5 py-2.5 text-xs text-[#235280] dark:border-[#2E4460] dark:bg-[#232F44] dark:text-[#BAE0FF]">
          <span>Aktifkan notifikasi browser biar muncul di layar</span>
          <button
            type="button"
            onClick={handleEnableNotif}
            className="shrink-0 rounded-xl bg-[#5CA4EA] px-3 py-1 text-[11px] font-bold text-white"
          >
            Izinkan
          </button>
        </div>
      )}

      {isFormOpen && (
        <form
          onSubmit={handleAdd}
          className="mb-5 space-y-3.5 rounded-2xl border border-[#FAD2E1] bg-[#FFF8FB] p-4 dark:border-[#3D2B3E] dark:bg-[#25283C]"
        >
          <div className="flex gap-2">
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              required
              className="min-h-[42px] w-[116px] shrink-0 rounded-xl border-2 border-[#F3B5CC] bg-white px-2.5 text-sm font-bold text-[#2A3142] outline-none focus:border-[#EC4899] dark:border-[#4A354E] dark:bg-[#1A1D2B] dark:text-white"
            />
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Misal: Berangkat kampus / ke warung"
              className="min-h-[42px] flex-1 rounded-xl border-2 border-[#F3B5CC] bg-white px-3 text-xs font-medium text-[#2A3142] outline-none focus:border-[#EC4899] dark:border-[#4A354E] dark:bg-[#1A1D2B] dark:text-white"
            />
          </div>

          <div className="grid grid-cols-7 gap-1">
            {DAY_LABELS.map((d) => {
              const active = selectedDays.includes(d.value);
              return (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => toggleDay(d.value)}
                  className={`min-h-[32px] rounded-xl text-[11px] font-bold ${
                    active
                      ? "bg-[#EC4899] text-white"
                      : "bg-white text-[#635660] hover:bg-[#FDE4EC] dark:bg-[#1A1D2B] dark:text-[#B5A9BA]"
                  }`}
                >
                  {d.short}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <span className="mb-1 block text-[11px] font-bold text-[#6E5D6A] dark:text-[#B5A9BA]">
                Ceklis terkait
              </span>
              <div className="flex flex-wrap gap-1">
                {SITUATIONS.map((sit) => (
                  <button
                    key={sit}
                    type="button"
                    onClick={() => setSituation(sit)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      situation === sit
                        ? "bg-[#5CA4EA] text-white"
                        : "bg-white text-[#5C667E] dark:bg-[#1A1D2B] dark:text-[#B5A9BA]"
                    }`}
                  >
                    {sit}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-1 block text-[11px] font-bold text-[#6E5D6A] dark:text-[#B5A9BA]">
                Ingatkan awal
              </span>
              <div className="flex flex-wrap gap-1">
                {PRE_ALERT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPreAlertMinutes(opt.value)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      preAlertMinutes === opt.value
                        ? "bg-[#2A3142] text-white dark:bg-[#EC4899]"
                        : "bg-white text-[#5C667E] dark:bg-[#1A1D2B] dark:text-[#B5A9BA]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#6E5D6A] dark:text-[#B5A9BA]">
                Nada alarm
              </span>
              <button
                type="button"
                onClick={() => setShowAudioCreator((v) => !v)}
                className="text-[11px] font-bold text-[#EC4899] hover:underline"
              >
                {showAudioCreator
                  ? "Tutup rekam/upload"
                  : "+ Rekam / upload suara"}
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {allRingtoneChoices.map((rt) => {
                const active = ringtone === rt.value;
                return (
                  <button
                    key={rt.value}
                    type="button"
                    data-sound="none"
                    onClick={() => {
                      setRingtone(rt.value);
                      playAlarmMelody(rt.value);
                    }}
                    className={`min-h-[32px] rounded-xl border px-3 text-[11px] font-bold ${
                      active
                        ? "border-[#EC4899] bg-[#FDE4EC] text-[#B82E62] dark:border-[#FF8FB7] dark:bg-[#3A2336] dark:text-[#FF9EC2]"
                        : "border-[#EADCE3] bg-white text-[#5C667E] dark:border-[#343850] dark:bg-[#1A1D2B] dark:text-[#B5A9BA]"
                    }`}
                  >
                    {rt.label}
                  </button>
                );
              })}
            </div>

            {showAudioCreator && (
              <div className="mt-2.5 rounded-2xl border border-[#F3DCE6] bg-white p-3 dark:border-[#3D2B3E] dark:bg-[#1A1D2B]">
                <CustomAudioStudio
                  selectedRingtone={ringtone}
                  onSelectRingtone={(id) => setRingtone(id)}
                  compact
                />
              </div>
            )}
          </div>

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan singkat atau link (opsional)"
            className="min-h-[38px] w-full rounded-xl border border-[#F3B5CC] bg-white px-3 text-xs font-medium text-[#2A3142] outline-none focus:border-[#EC4899] dark:border-[#4A354E] dark:bg-[#1A1D2B] dark:text-white"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setStrictCheck((v) => !v)}
                className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                  strictCheck
                    ? "bg-[#5CA4EA] text-white"
                    : "bg-white text-[#635660] dark:bg-[#1A1D2B] dark:text-[#B5A9BA]"
                }`}
              >
                Anti-lupa: {strictCheck ? "ON" : "OFF"}
              </button>

              <button
                type="button"
                onClick={() => setVoiceAlert((v) => !v)}
                className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                  voiceAlert
                    ? "bg-[#EC4899] text-white"
                    : "bg-white text-[#635660] dark:bg-[#1A1D2B] dark:text-[#B5A9BA]"
                }`}
              >
                Suara baca: {voiceAlert ? "ON" : "OFF"}
              </button>
            </div>

            <button
              type="submit"
              data-sound="save"
              className="min-h-[38px] rounded-2xl bg-gradient-to-r from-[#FF8FB7] to-[#EC4899] px-4 text-xs font-bold text-white"
            >
              Tambah pengingat
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2.5">
        {reminders.map((item) => {
          const countdown =
            item.enabled && nowDate ? getCountdownInfo(item, nowDate) : null;

          return (
            <div
              key={item.id}
              className={`rounded-2xl border p-3.5 transition ${
                item.enabled
                  ? "border-[#F8BBD0] bg-gradient-to-r from-[#FFF7FA] to-[#F6FAFF] dark:border-[#4D324D] dark:from-[#2C2133] dark:to-[#1F2A3E]"
                  : "border-[#ECE6EA] bg-[#FAF8F9] opacity-65 dark:border-[#2F3346] dark:bg-[#232638]"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-display text-lg font-bold text-[#D93875] dark:text-[#FF8FB7]">
                      {item.snoozeTargetTime || item.time}
                    </span>
                    <span className="rounded-full bg-[#DCEEFF] px-2 py-0.5 text-[10px] font-bold text-[#245482] dark:bg-[#253650] dark:text-[#9CCBF4]">
                      {item.situation}
                    </span>
                    <span className="text-[11px] font-medium text-[#6E5D6A] dark:text-[#B5A9BA]">
                      {formatDaysSummary(item.days)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-bold text-[#2A3142] dark:text-[#F4EFF6]">
                    {item.label}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    data-sound="none"
                    onClick={() => triggerTestAlarm(item)}
                    className="rounded-xl bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[#2A3142] dark:bg-[#1A1D2B] dark:text-white"
                  >
                    Tes
                  </button>
                  <button
                    type="button"
                    data-sound="check"
                    onClick={() => toggleReminder(item.id)}
                    className={`min-h-[30px] rounded-full px-3 text-[11px] font-bold ${
                      item.enabled
                        ? "bg-[#EC4899] text-white"
                        : "bg-[#E5DCE1] text-[#5F545B] dark:bg-[#35394F] dark:text-[#B5A9BA]"
                    }`}
                  >
                    {item.enabled ? "AKTIF" : "MATI"}
                  </button>
                  <button
                    type="button"
                    data-sound="delete"
                    onClick={() => deleteReminder(item.id)}
                    aria-label="Hapus pengingat"
                    className="px-1.5 py-1 text-xs font-bold text-[#8E7D87] hover:text-[#BE185D]"
                  >
                    ×
                  </button>
                </div>
              </div>

              {countdown && (
                <div className="mt-2.5">
                  <div className="mb-1 flex justify-between text-[11px] font-semibold text-[#C9366E] dark:text-[#FF9EC2]">
                    <span>{countdown.text}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white dark:bg-[#1A1D2B]">
                    <div
                      style={{ width: `${countdown.progressPct}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-[#FF8FB7] to-[#5CA4EA]"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}