"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  playAlarmMelody,
  playCheckChime,
  playPreAlertChime,
  sendBrowserNotification,
  speakAlarmText,
  stopAlarmSpeech,
  stopCustomAudioPlayback,
  triggerAlarmVibration,
  unlockAudioContext,
} from "@/lib/alarmSound";
import { triggerPopup } from "@/lib/feedback";
import {
  DEFAULT_CHECKLISTS,
  DEFAULT_REMINDERS,
  DepartureReminder,
  normalizeReminder,
  SituationChecklists,
} from "@/types/catet";

const REMINDERS_KEY = "catet:reminders:v1";
const CHECKLISTS_KEY = "catet:quick-checklist:v1";

function getTodayKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getCurrentHHMM(date = new Date()): string {
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function addMinutesToHHMM(baseDate: Date, minsToAdd: number): string {
  const future = new Date(baseDate.getTime() + minsToAdd * 60_000);
  return getCurrentHHMM(future);
}

function subtractMinutesFromHHMM(timeStr: string, minsToSubtract: number): string {
  const [hStr, mStr] = timeStr.split(":");
  const h = Number(hStr) || 0;
  const m = Number(mStr) || 0;
  const totalMins = (h * 60 + m - minsToSubtract + 1440) % 1440;
  const outH = String(Math.floor(totalMins / 60)).padStart(2, "0");
  const outM = String(totalMins % 60).padStart(2, "0");
  return `${outH}:${outM}`;
}

function isDayAllowed(days: number[], todayDow: number): boolean {
  if (!days || days.length === 0) return true;
  return days.includes(todayDow);
}

function readLatestReminders(): DepartureReminder[] {
  if (typeof window === "undefined") return DEFAULT_REMINDERS;
  try {
    const raw = window.localStorage.getItem(REMINDERS_KEY);
    if (!raw) return DEFAULT_REMINDERS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.map((item) => normalizeReminder(item))
      : DEFAULT_REMINDERS;
  } catch {
    return DEFAULT_REMINDERS;
  }
}

function readLatestChecklists(): SituationChecklists {
  if (typeof window === "undefined") return DEFAULT_CHECKLISTS;
  try {
    const raw = window.localStorage.getItem(CHECKLISTS_KEY);
    if (!raw) return DEFAULT_CHECKLISTS;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object"
      ? { ...DEFAULT_CHECKLISTS, ...parsed }
      : DEFAULT_CHECKLISTS;
  } catch {
    return DEFAULT_CHECKLISTS;
  }
}

export default function ReminderWatcher() {
  const [ringingReminder, setRingingReminder] =
    useState<DepartureReminder | null>(null);
  const [latestChecklists, setLatestChecklists] =
    useState<SituationChecklists>(DEFAULT_CHECKLISTS);
  const [isMuted, setIsMuted] = useState(false);
  const [ringSeconds, setRingSeconds] = useState(0);
  const [copiedNote, setCopiedNote] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [strictHint, setStrictHint] = useState(false);

  const holdTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const handleUnlock = () => unlockAudioContext();
    window.addEventListener("pointerdown", handleUnlock, { passive: true });
    window.addEventListener("keydown", handleUnlock, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", handleUnlock);
      window.removeEventListener("keydown", handleUnlock);
    };
  }, []);

  const triggerRinging = useCallback(
    (reminder: DepartureReminder, checklists: SituationChecklists) => {
      setLatestChecklists(checklists);
      setRingingReminder(reminder);
      setIsMuted(false);
      setRingSeconds(0);
      setHoldProgress(0);
      setStrictHint(false);

      playAlarmMelody(reminder.ringtone);
      triggerAlarmVibration();

      const unchecked = (checklists[reminder.situation] ?? []).filter(
        (c) => !c.checked
      );

      if (reminder.voiceAlert) {
        const itemsSpeech =
          unchecked.length > 0
            ? `Jangan lupa cek ${unchecked.map((u) => u.label).join(", ")}.`
            : `Barang untuk ${reminder.situation} sudah aman.`;
        speakAlarmText(`${reminder.label}. ${itemsSpeech}`);
      }

      const bodyText =
        unchecked.length > 0
          ? `Cek ${unchecked.length} barang (${reminder.situation}): ${unchecked
              .map((u) => u.label)
              .join(", ")}`
          : `Barang buat ${reminder.situation} udah aman.`;

      sendBrowserNotification(`${reminder.label} (${reminder.time})`, bodyText);
    },
    []
  );

  const evaluateAlarms = useCallback(() => {
    const now = new Date();
    const reminders = readLatestReminders();
    const checklists = readLatestChecklists();
    const nowTime = getCurrentHHMM(now);
    const todayKey = getTodayKey(now);
    const todayDow = now.getDay();

    let updatedList = [...reminders];
    let didMutate = false;

    const duePreAlert = updatedList.find(
      (r) =>
        r.enabled &&
        r.preAlertMinutes > 0 &&
        isDayAllowed(r.days, todayDow) &&
        r.lastPreAlertDate !== todayKey &&
        subtractMinutesFromHHMM(r.time, r.preAlertMinutes) === nowTime
    );

    if (duePreAlert) {
      updatedList = updatedList.map((item) =>
        item.id === duePreAlert.id
          ? { ...item, lastPreAlertDate: todayKey }
          : item
      );
      didMutate = true;
      playPreAlertChime();

      const unchecked = (checklists[duePreAlert.situation] ?? []).filter(
        (c) => !c.checked
      );
      const hintMsg =
        unchecked.length > 0
          ? `Masih ada ${unchecked.length} barang belum dicek.`
          : `Barang ${duePreAlert.situation} aman, siap jam ${duePreAlert.time}.`;

      triggerPopup({
        title: `${duePreAlert.preAlertMinutes} menit lagi: ${duePreAlert.label}`,
        message: hintMsg,
        tone: "blue",
      });
    }

    const dueMain = updatedList.find((r) => {
      if (!r.enabled) return false;
      if (r.snoozeTargetTime && r.snoozeTargetTime === nowTime) {
        return true;
      }
      return (
        r.time === nowTime &&
        isDayAllowed(r.days, todayDow) &&
        r.lastTriggeredDate !== todayKey
      );
    });

    if (dueMain) {
      const isOneTime = dueMain.days.length === 0;
      updatedList = updatedList.map((item) =>
        item.id === dueMain.id
          ? {
              ...item,
              lastTriggeredDate: todayKey,
              snoozeTargetTime: null,
              enabled: isOneTime ? false : item.enabled,
            }
          : item
      );
      didMutate = true;
      triggerRinging(dueMain, checklists);
    }

    if (didMutate) {
      try {
        window.localStorage.setItem(REMINDERS_KEY, JSON.stringify(updatedList));
        window.dispatchEvent(new Event("catet:reminders-updated"));
      } catch {
        // Abaikan
      }
    }
  }, [triggerRinging]);

  useEffect(() => {
    evaluateAlarms();
    const timer = window.setInterval(evaluateAlarms, 1000);
    window.addEventListener("catet:reminders-updated", evaluateAlarms);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("catet:reminders-updated", evaluateAlarms);
    };
  }, [evaluateAlarms]);

  useEffect(() => {
    if (!ringingReminder) return;

    const secondCounter = window.setInterval(() => {
      setRingSeconds((s) => s + 1);
    }, 1000);

    const repeatChime = window.setInterval(() => {
      if (!isMuted && !ringingReminder.ringtone.startsWith("custom:")) {
        playAlarmMelody(ringingReminder.ringtone);
        triggerAlarmVibration();
      }
    }, 3600);

    return () => {
      window.clearInterval(secondCounter);
      window.clearInterval(repeatChime);
    };
  }, [ringingReminder, isMuted]);

  useEffect(() => {
    const handleManualTest = (e: Event) => {
      const custom = e as CustomEvent<Partial<DepartureReminder>>;
      if (custom.detail) {
        const normalized = normalizeReminder(custom.detail);
        triggerRinging(normalized, readLatestChecklists());
      }
    };

    window.addEventListener("catet:test-alarm", handleManualTest);
    return () =>
      window.removeEventListener("catet:test-alarm", handleManualTest);
  }, [triggerRinging]);

  const stopAndCloseAlarm = useCallback(() => {
    stopAlarmSpeech();
    stopCustomAudioPlayback();
    if (holdTimerRef.current) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldProgress(0);
    setRingingReminder(null);
  }, []);

  const handleToggleChecklistItemInModal = (itemId: string) => {
    if (!ringingReminder) return;
    const situation = ringingReminder.situation;
    const currentList = latestChecklists[situation] ?? [];
    const updatedSituationList = currentList.map((item) =>
      item.id === itemId ? { ...item, checked: !item.checked } : item
    );

    const nextChecklists: SituationChecklists = {
      ...latestChecklists,
      [situation]: updatedSituationList,
    };

    setLatestChecklists(nextChecklists);
    setStrictHint(false);

    try {
      window.localStorage.setItem(
        CHECKLISTS_KEY,
        JSON.stringify(nextChecklists)
      );
      window.dispatchEvent(new Event("catet:checklists-updated"));
    } catch {
      // Abaikan
    }
  };

  const handleSnooze = (minutes: number) => {
    if (!ringingReminder) return;
    const nextTime = addMinutesToHHMM(new Date(), minutes);
    const reminders = readLatestReminders();
    const exists = reminders.some((r) => r.id === ringingReminder.id);

    const updated = exists
      ? reminders.map((r) =>
          r.id === ringingReminder.id
            ? { ...r, enabled: true, snoozeTargetTime: nextTime }
            : r
        )
      : [
          {
            ...ringingReminder,
            enabled: true,
            snoozeTargetTime: nextTime,
          },
          ...reminders,
        ];

    try {
      window.localStorage.setItem(REMINDERS_KEY, JSON.stringify(updated));
      window.dispatchEvent(new Event("catet:reminders-updated"));
    } catch {
      // Abaikan
    }

    stopAndCloseAlarm();
    triggerPopup({
      title: `Ditunda ${minutes} menit`,
      message: `Bunyi lagi jam ${nextTime}.`,
      tone: "blue",
    });
  };

  const startHoldDismiss = () => {
    if (holdTimerRef.current) window.clearInterval(holdTimerRef.current);
    const startedAt = Date.now();
    const duration = 1400;

    holdTimerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const pct = Math.min(100, Math.round((elapsed / duration) * 100));
      setHoldProgress(pct);
      if (pct >= 100) {
        if (holdTimerRef.current) window.clearInterval(holdTimerRef.current);
        playCheckChime();
        stopAndCloseAlarm();
        triggerPopup({
          title: "Alarm dimatikan",
          tone: "pink",
        });
      }
    }, 30);
  };

  const cancelHoldDismiss = () => {
    if (holdTimerRef.current) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldProgress(0);
  };

  if (!ringingReminder) return null;

  const relatedItems = latestChecklists[ringingReminder.situation] ?? [];
  const uncheckedItems = relatedItems.filter((item) => !item.checked);
  const needsHoldToDismiss =
    ringingReminder.strictCheck && uncheckedItems.length > 0;

  const formattedRingDuration = `${String(Math.floor(ringSeconds / 60)).padStart(
    2,
    "0"
  )}:${String(ringSeconds % 60).padStart(2, "0")}`;

  const isNoteUrl = /^https?:\/\//i.test(ringingReminder.note.trim());

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Alarm pengingat"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#181B29]/75 p-4 backdrop-blur-md"
    >
      <div className="animate-modal-spring relative w-full max-w-md overflow-hidden rounded-[32px] border-2 border-[#FF9EC2] bg-white shadow-[0_24px_60px_rgba(236,72,153,0.35)] dark:border-[#5B3956] dark:bg-[#1B1E2E]">
        <div className="bg-gradient-to-r from-[#FF8BB5] via-[#F77EB0] to-[#7AB8F5] px-5 pb-5 pt-4 text-white">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full bg-white/25 px-3 py-1 text-xs font-bold">
              {ringingReminder.situation}
            </span>
            <span className="rounded-full bg-black/20 px-2.5 py-0.5 font-mono text-xs font-bold">
              {formattedRingDuration}
            </span>
          </div>

          <div className="mt-3 flex items-baseline justify-between gap-3">
            <h2 className="font-display text-xl font-bold leading-snug">
              {ringingReminder.label}
            </h2>
            <span className="font-display text-3xl font-bold tracking-tight">
              {ringingReminder.time}
            </span>
          </div>

          {ringingReminder.note && (
            <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl bg-white/20 px-3.5 py-2 text-xs">
              <p className="line-clamp-2 font-medium text-white">
                {ringingReminder.note}
              </p>
              {isNoteUrl ? (
                <a
                  href={ringingReminder.note.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 rounded-xl bg-white px-2.5 py-1 text-[11px] font-bold text-[#C9366E]"
                >
                  Buka link
                </a>
              ) : (
                <button
                  type="button"
                  data-sound="check"
                  onClick={() => {
                    navigator.clipboard?.writeText(ringingReminder.note);
                    setCopiedNote(true);
                    window.setTimeout(() => setCopiedNote(false), 1500);
                  }}
                  className="shrink-0 rounded-xl bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[#C9366E]"
                >
                  {copiedNote ? "Tersalin" : "Salin"}
                </button>
              )}
            </div>
          )}
        </div>

        <div className="p-5">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-display text-xs font-bold text-[#2A3142] dark:text-[#F7F2F9]">
              Cek barang ({ringingReminder.situation})
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                uncheckedItems.length === 0
                  ? "bg-[#DCEEFF] text-[#245482] dark:bg-[#243652] dark:text-[#9CCBF4]"
                  : "bg-[#FDE4EC] text-[#B82E62] dark:bg-[#38233A] dark:text-[#FF9EC2]"
              }`}
            >
              {uncheckedItems.length === 0
                ? "Semua aman"
                : `${uncheckedItems.length} belum dicek`}
            </span>
          </div>

          {relatedItems.length > 0 && (
            <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
              {relatedItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  data-sound="check"
                  onClick={() => handleToggleChecklistItemInModal(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-2xl border px-3 py-2 text-left text-xs font-bold transition ${
                    item.checked
                      ? "border-[#9CCBF4] bg-[#EDF6FF] text-[#22517D] dark:border-[#2E4460] dark:bg-[#223047] dark:text-[#BAE0FF]"
                      : "border-[#FAD2E1] bg-[#FFF6FA] text-[#2A3142] hover:border-[#EC4899] dark:border-[#3D2B3E] dark:bg-[#25283C] dark:text-[#F4EFF6]"
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 text-[11px] ${
                      item.checked
                        ? "border-[#5CA4EA] bg-[#5CA4EA] text-white"
                        : "border-[#F29EC0] bg-white dark:bg-[#1A1D2B]"
                    }`}
                  >
                    {item.checked ? "✓" : ""}
                  </span>
                  <span className={item.checked ? "line-through opacity-75" : ""}>
                    {item.label}
                  </span>
                </button>
              ))}
            </div>
          )}

          <div className="mt-4 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleSnooze(5)}
              className="min-h-[38px] rounded-2xl border border-[#B9DCF8] bg-[#EEF7FF] px-2 text-xs font-bold text-[#245482] dark:border-[#2E4460] dark:bg-[#243248] dark:text-[#BAE0FF]"
            >
              +5 menit
            </button>

            <button
              type="button"
              onClick={() => handleSnooze(10)}
              className="min-h-[38px] rounded-2xl border border-[#B9DCF8] bg-[#EEF7FF] px-2 text-xs font-bold text-[#245482] dark:border-[#2E4460] dark:bg-[#243248] dark:text-[#BAE0FF]"
            >
              +10 menit
            </button>

            <button
              type="button"
              data-sound="none"
              onClick={() => {
                setIsMuted((prev) => {
                  const next = !prev;
                  if (next) {
                    stopAlarmSpeech();
                    stopCustomAudioPlayback();
                  } else {
                    playAlarmMelody(ringingReminder.ringtone);
                  }
                  return next;
                });
              }}
              className={`min-h-[38px] rounded-2xl border px-2 text-xs font-bold ${
                isMuted
                  ? "border-[#F5B5CC] bg-[#FFF0F6] text-[#B82E62] dark:border-[#4D324D] dark:bg-[#342336] dark:text-[#FF9EC2]"
                  : "border-[#E5D7DF] bg-[#FAF6F8] text-[#4A3D46] dark:border-[#393D54] dark:bg-[#2A2E42] dark:text-[#E2D8E6]"
              }`}
            >
              {isMuted ? "Dibisukan" : "Bisukan"}
            </button>
          </div>

          <div className="mt-3">
            {needsHoldToDismiss ? (
              <div>
                <button
                  type="button"
                  data-sound="none"
                  onPointerDown={startHoldDismiss}
                  onPointerUp={cancelHoldDismiss}
                  onPointerLeave={cancelHoldDismiss}
                  onPointerCancel={cancelHoldDismiss}
                  onClick={() => setStrictHint(true)}
                  className="relative min-h-[48px] w-full overflow-hidden rounded-2xl bg-[#2A3142] px-4 text-xs font-bold text-white shadow-md select-none dark:bg-[#323750]"
                >
                  <span
                    style={{ width: `${holdProgress}%` }}
                    className="pointer-events-none absolute inset-y-0 left-0 bg-gradient-to-r from-[#FF8FB7] to-[#EC4899] transition-[width] duration-75"
                  />
                  <span className="relative z-10">
                    {holdProgress > 0
                      ? `Tahan terus... ${holdProgress}%`
                      : "Tahan 1,5 detik untuk matikan"}
                  </span>
                </button>
                {strictHint && (
                  <p className="mt-1.5 text-center text-[11px] font-medium text-[#C9366E] dark:text-[#FF9EC2]">
                    Centang barang dulu untuk matikan sekali klik, atau tahan
                    tombol di atas.
                  </p>
                )}
              </div>
            ) : (
              <button
                type="button"
                data-sound="check"
                onClick={() => {
                  stopAndCloseAlarm();
                  triggerPopup({
                    title: "Alarm dimatikan",
                    tone: "pink",
                  });
                }}
                className="min-h-[48px] w-full rounded-2xl bg-gradient-to-r from-[#FF8FB7] via-[#F77EB0] to-[#5CA4EA] px-4 text-sm font-bold text-white shadow-md"
              >
                Matikan alarm
              </button>
            )}
          </div>

          <div className="mt-2.5 text-center">
            <Link
              href="/ceklis"
              onClick={stopAndCloseAlarm}
              className="text-[11px] font-bold text-[#6E5D6A] hover:underline dark:text-[#B5A9BA]"
            >
              Buka halaman ceklis →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}