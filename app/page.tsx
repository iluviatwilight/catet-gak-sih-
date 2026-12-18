"use client";

import React, {
  ChangeEvent,
  FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

type SituationKey = "Keluar Rumah" | "Berangkat" | "Mau Tidur";
type VaultTag = "Penting" | "Resep" | "Modul" | "Link";
type TabId =
  | "dashboard"
  | "fokus"
  | "ingatan"
  | "target"
  | "ceklis"
  | "brankas"
  | "pengaturan";
type MobileTabId = Extract<
  TabId,
  "dashboard" | "ingatan" | "ceklis" | "brankas"
>;

interface ChecklistItem {
  id: string;
  label: string;
  checked: boolean;
}

type SituationChecklists = Record<SituationKey, ChecklistItem[]>;

interface ReminderItem {
  id: string;
  label: string;
  time: string;
  situation: SituationKey;
  enabled: boolean;
  lastTriggeredDate: string | null;
  days: number[];
  preAlertMinutes: number;
  lastPreAlertDate: string | null;
  ringtone: string;
  customSoundId: string | null;
  note: string;
  strictCheck: boolean;
  voiceAlert: boolean;
  snoozeTargetTime: string | null;
}

interface VaultItem {
  id: string;
  title: string;
  content: string;
  tag: VaultTag;
  archived: boolean;
  createdAt: string;
}

interface IndoorSpot {
  id: string;
  label: string;
  emoji: string;
}

interface SinggahLog {
  id: string;
  place: string;
  note: string;
  coords: { lat: number; lng: number } | null;
  timeStr: string;
  dateStr: string;
}

interface ContextFocus {
  text: string;
  updatedAt: string | null;
}

interface MemoryItem {
  id: string;
  text: string;
  spot: string;
  spotEmoji: string;
  done: boolean;
  createdAt: string;
}

interface DailyTarget {
  dateKey: string;
  text: string;
  done: boolean;
  lowEnergy: boolean;
}

interface CustomSound {
  id: string;
  name: string;
  source: "recorded" | "uploaded";
  dataUrl: string;
}

interface PopupPayload {
  title: string;
  message?: string;
  tone?: "pink" | "blue" | "celebrate";
  celebrate?: boolean;
}

interface PopupItem extends PopupPayload {
  id: number;
}

const DEFAULT_CHECKLISTS: SituationChecklists = {
  "Keluar Rumah": [
    { id: "kr-1", label: "HP & Powerbank", checked: false },
    { id: "kr-2", label: "Dompet & Kartu Penting", checked: false },
    { id: "kr-3", label: "Kunci Rumah / Motor", checked: false },
    { id: "kr-4", label: "Charger / TWS", checked: false },
  ],
  "Mau Tidur": [
    { id: "mt-1", label: "Kunci Pintu & Jendela", checked: false },
    { id: "mt-2", label: "Colok Charger HP", checked: false },
    { id: "mt-3", label: "Matikan Kompor & Lampu", checked: false },
  ],
  Berangkat: [
    { id: "br-1", label: "Laptop & Charger", checked: false },
    { id: "br-2", label: "KTM / Kartu Akses", checked: false },
    { id: "br-3", label: "Botol Minum & Jas Hujan", checked: false },
  ],
};

const DEFAULT_REMINDERS: ReminderItem[] = [
  {
    id: "rem-1",
    label: "Berangkat Kuliah Pagi",
    time: "07:15",
    situation: "Berangkat",
    enabled: true,
    lastTriggeredDate: null,
    days: [1, 2, 3, 4, 5],
    preAlertMinutes: 10,
    lastPreAlertDate: null,
    ringtone: "pastel",
    customSoundId: null,
    note: "Jangan lupa cek KTM & jas hujan di jok motor",
    strictCheck: true,
    voiceAlert: false,
    snoozeTargetTime: null,
  },
  {
    id: "rem-2",
    label: "Cek Pintu & Charger Sebelum Tidur",
    time: "22:30",
    situation: "Mau Tidur",
    enabled: false,
    lastTriggeredDate: null,
    days: [0, 1, 2, 3, 4, 5, 6],
    preAlertMinutes: 5,
    lastPreAlertDate: null,
    ringtone: "calm",
    customSoundId: null,
    note: "Pastikan gerbang udah dikunci",
    strictCheck: true,
    voiceAlert: false,
    snoozeTargetTime: null,
  },
];

const DEFAULT_VAULT: VaultItem[] = [
  {
    id: "v-1",
    title: "Link Zoom Kuliah & Presensi",
    content: "https://zoom.us/j/982341234 — Passcode: kuliahyuk",
    tag: "Link",
    archived: false,
    createdAt: "2026-12-16T00:00:00.000Z",
  },
  {
    id: "v-2",
    title: "Resep Telur Dadar Crispy Anak Kos",
    content:
      "2 butir telur, 1 sdm tepung maizena dilarutkan 2 sdm air, bawang merah iris tipis, goreng di minyak panas.",
    tag: "Resep",
    archived: false,
    createdAt: "2026-12-16T00:00:00.000Z",
  },
];

const DEFAULT_INDOOR_SPOTS: IndoorSpot[] = [
  { id: "spot-kamar", label: "Kamar", emoji: "🛏️" },
  { id: "spot-meja", label: "Meja", emoji: "🪑" },
  { id: "spot-tas", label: "Tas", emoji: "🎒" },
  { id: "spot-rak-sepatu", label: "Rak Sepatu", emoji: "👟" },
  { id: "spot-dapur", label: "Dapur", emoji: "🍳" },
];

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

const RINGTONE_OPTIONS = [
  { value: "pastel", label: "✨ Pastel" },
  { value: "rush", label: "🚀 Rush" },
  { value: "retro", label: "🎮 Retro" },
  { value: "calm", label: "🌊 Calm" },
];

const PRE_ALERT_OPTIONS = [
  { value: 0, label: "Pas jamnya" },
  { value: 5, label: "5 mnt sblm" },
  { value: 10, label: "10 mnt sblm" },
  { value: 15, label: "15 mnt sblm" },
];

const VAULT_TAGS: VaultTag[] = ["Penting", "Resep", "Modul", "Link"];

const TAG_LABELS: Record<VaultTag, string> = {
  Penting: "📌 Penting",
  Resep: "🍳 Resep",
  Modul: "📚 Modul",
  Link: "🔗 Link",
};

const TAG_STYLES: Record<VaultTag, string> = {
  Penting: "bg-[#FF8FB7] text-white border-[#F472B6]",
  Resep: "bg-[#FDBA74] text-[#431407] border-[#FB923C]",
  Modul: "bg-[#60A5FA] text-white border-[#3B82F6]",
  Link: "bg-[#A78BFA] text-white border-[#8B5CF6]",
};

const MOBILE_NAV_ITEMS: { id: MobileTabId; label: string }[] = [
  { id: "dashboard", label: "Beranda" },
  { id: "ingatan", label: "Spot" },
  { id: "ceklis", label: "Alarm" },
  { id: "brankas", label: "Brankas" },
];

function createId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeReminder(raw: Partial<ReminderItem> = {}): ReminderItem {
  return {
    id: raw.id ?? createId(),
    label: raw.label ?? "Pengingat Berangkat",
    time: raw.time ?? "07:30",
    situation: raw.situation ?? "Berangkat",
    enabled: raw.enabled ?? true,
    lastTriggeredDate: raw.lastTriggeredDate ?? null,
    days: Array.isArray(raw.days) ? raw.days : [],
    preAlertMinutes:
      typeof raw.preAlertMinutes === "number" ? raw.preAlertMinutes : 0,
    lastPreAlertDate: raw.lastPreAlertDate ?? null,
    ringtone: raw.ringtone ?? "pastel",
    customSoundId: raw.customSoundId ?? null,
    note: raw.note ?? "",
    strictCheck: raw.strictCheck ?? true,
    voiceAlert: raw.voiceAlert ?? false,
    snoozeTargetTime: raw.snoozeTargetTime ?? null,
  };
}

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
  const future = new Date(baseDate.getTime() + minsToAdd * 60000);
  return getCurrentHHMM(future);
}

function subtractMinutesFromHHMM(
  timeStr: string,
  minsToSubtract: number
): string {
  const [hStr, mStr] = timeStr.split(":");
  const h = Number(hStr) || 0;
  const m = Number(mStr) || 0;
  const totalMins = (h * 60 + m - minsToSubtract + 1440) % 1440;
  const outH = String(Math.floor(totalMins / 60)).padStart(2, "0");
  const outM = String(totalMins % 60).padStart(2, "0");
  return `${outH}:${outM}`;
}

function formatFutureHHMM(minutesFromNow: number): string {
  const target = new Date(Date.now() + minutesFromNow * 60000);
  const hh = String(target.getHours()).padStart(2, "0");
  const mm = String(target.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

function isDayAllowed(days: number[], todayDow: number): boolean {
  if (!days || days.length === 0) return true;
  return days.includes(todayDow);
}

function formatSpokenTime(timeStr: string): string {
  if (!timeStr || !timeStr.includes(":")) return timeStr;
  const [hStr, mStr] = timeStr.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  if (m === 0) return `jam ${h} pas`;
  return `jam ${h} lewat ${m} menit`;
}

function useLocalStorage<T>(
  key: string,
  initialValue: T
): [T, (value: T | ((prev: T) => T)) => void] {
  const [storedValue, setStoredValue] = useState<T>(initialValue);

  useEffect(() => {
    try {
      const item = window.localStorage.getItem(key);
      if (item !== null) {
        setStoredValue(JSON.parse(item) as T);
      }
    } catch {}
  }, [key]);

  const setValue = useCallback(
    (value: T | ((prev: T) => T)) => {
      setStoredValue((prev) => {
        const nextValue = value instanceof Function ? value(prev) : value;
        try {
          window.localStorage.setItem(key, JSON.stringify(nextValue));
        } catch {}
        return nextValue;
      });
    },
    [key]
  );

  return [storedValue, setValue];
}

let sharedAudioCtx: AudioContext | null = null;
let globalButtonSoundEnabled = true;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function unlockAudioContext(): void {
  getAudioContext();
}

function playButtonPop(): void {
  if (!globalButtonSoundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.055);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  } catch {}
}

function playCheckChime(): void {
  if (!globalButtonSoundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    [587.33, 880].forEach((freq, idx) => {
      const start = ctx.currentTime + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.11, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.2);
    });
  } catch {}
}

function playSaveSuccess(): void {
  if (!globalButtonSoundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const start = ctx.currentTime + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.1, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  } catch {}
}

function playDeleteSwipe(): void {
  if (!globalButtonSoundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.09);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  } catch {}
}

function playCelebrationFanfare(): void {
  if (!globalButtonSoundEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((freq, idx) => {
      const start = ctx.currentTime + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.13, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  } catch {}
}

function playPreAlertChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    [659.25, 783.99, 987.77].forEach((freq, idx) => {
      const start = ctx.currentTime + idx * 0.12;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.35);
    });
  } catch {}
}

function playAlarmMelody(ringtone = "pastel"): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const patterns: Record<
    string,
    { notes: number[]; step: number; wave: OscillatorType; peak: number }
  > = {
    pastel: {
      notes: [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5],
      step: 0.16,
      wave: "triangle",
      peak: 0.2,
    },
    rush: {
      notes: [783.99, 987.77, 783.99, 1046.5, 880, 1174.66],
      step: 0.13,
      wave: "triangle",
      peak: 0.2,
    },
    retro: {
      notes: [587.33, 739.99, 880, 1174.66, 880, 1174.66],
      step: 0.14,
      wave: "sine",
      peak: 0.18,
    },
    calm: {
      notes: [392.0, 493.88, 587.33, 739.99, 880.0],
      step: 0.24,
      wave: "sine",
      peak: 0.2,
    },
  };

  const selected = patterns[ringtone] || patterns.pastel;

  try {
    selected.notes.forEach((freq, idx) => {
      const start = ctx.currentTime + idx * selected.step;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = selected.wave;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(selected.peak, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.4);
    });
  } catch {}
}

function triggerAlarmVibration(): void {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate([300, 140, 300, 140, 480]);
    } catch {}
  }
}

function speakAlarmText(text: string): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "id-ID";
    utterance.rate = 0.94;
    utterance.pitch = 0.96;
    window.speechSynthesis.speak(utterance);
  } catch {}
}

function stopAlarmSpeech(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {}
}

function getCountdownInfo(
  rem: ReminderItem,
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
    candidate = new Date(candidate.getTime() + 24 * 3600000);
  }

  if (rem.days && rem.days.length > 0 && !rem.snoozeTargetTime) {
    for (let i = 0; i < 7; i++) {
      if (rem.days.includes(candidate.getDay())) break;
      candidate = new Date(candidate.getTime() + 24 * 3600000);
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
  if (days > 0) {
    text = `${days} hari ${hours} jam lagi`;
  } else if (hours > 0) {
    text = `${hours} jam ${mins} mnt lagi`;
  } else if (mins > 0) {
    text = `${mins} mnt ${secs} dtk lagi`;
  } else {
    text = `${secs} detik lagi!`;
  }

  const windowSec = 12 * 3600;
  const clamped = Math.min(windowSec, diffSec);
  const progressPct = Math.max(
    6,
    Math.min(100, Math.round(((windowSec - clamped) / windowSec) * 100))
  );

  return { text, progressPct };
}

function getShortCountdown(rem: ReminderItem, now: Date): string {
  const activeTime = rem.snoozeTargetTime || rem.time;
  const [hStr, mStr] = activeTime.split(":");
  let candidate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    Number(hStr) || 0,
    Number(mStr) || 0,
    0
  );
  if (candidate.getTime() <= now.getTime()) {
    candidate = new Date(candidate.getTime() + 24 * 3600000);
  }
  const diffSec = Math.max(
    0,
    Math.floor((candidate.getTime() - now.getTime()) / 1000)
  );
  const hours = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  if (hours > 0) return `${hours}j ${mins}m lagi`;
  if (mins > 0) return `${mins}m ${secs}d lagi`;
  return `${secs}d lagi!`;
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

function buildFallbackTitle(content: string): string {
  const firstLine =
    content
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line.length > 0) ?? "Catatan tersimpan";

  if (firstLine.length <= 44) return firstLine;
  return `${firstLine.slice(0, 44).trimEnd()}...`;
}

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

function MobileNavIcon({ id, active }: { id: MobileTabId; active: boolean }) {
  const cls = `h-5 w-5 transition-colors ${
    active
      ? "text-[#EC4899] dark:text-[#FF8FB7]"
      : "text-[#8A7D88] dark:text-[#8E869A]"
  }`;

  if (id === "dashboard") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={cls}
      >
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
      </svg>
    );
  }
  if (id === "ingatan") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={cls}
      >
        <path d="M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10Z" />
        <circle cx="12" cy="11" r="2.2" />
      </svg>
    );
  }
  if (id === "ceklis") {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={cls}
      >
        <circle cx="12" cy="13" r="7.5" />
        <path d="M12 9.5V13l2.2 1.5M5 3.5 2.5 6M19 3.5 21.5 6" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cls}
    >
      <rect x="4" y="10" width="16" height="10" rx="2.5" />
      <path d="M8 10V7.5a4 4 0 0 1 8 0V10" />
    </svg>
  );
}

function PageHeader({
  title,
  subtitle,
  onBack,
}: {
  title: string;
  subtitle: string;
  onBack: () => void;
}) {
  return (
    <header className="mb-6 flex items-center gap-3.5 rounded-3xl border border-[#F5D0DF] bg-[#FFFDF9]/95 p-4 shadow-[0_6px_20px_rgba(244,114,182,0.08)] dark:border-[#3D2B3E] dark:bg-[#1E2132]/95">
      <button
        type="button"
        onClick={onBack}
        aria-label="Kembali ke Dashboard"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF8FB7] to-[#7AB8F5] text-sm font-bold text-white shadow-xs transition hover:brightness-105"
      >
        ←
      </button>

      <div className="min-w-0 flex-1">
        <h1 className="font-display truncate text-xl font-bold text-[#2A3142] dark:text-[#F7F2F9]">
          {title}
        </h1>
        <p className="truncate text-xs font-medium text-[#6B5A67] dark:text-[#B5A9BA]">
          {subtitle}
        </p>
      </div>
    </header>
  );
}

function ContextAnchor({
  value,
  onChange,
  triggerPopup,
}: {
  value: ContextFocus;
  onChange: (next: ContextFocus) => void;
  triggerPopup: (payload: PopupPayload) => void;
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(value.text);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const cancelledRef = useRef(false);

  useEffect(() => {
    if (!isEditing) {
      setDraft(value.text);
    }
  }, [value.text, isEditing]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const startEditing = () => {
    cancelledRef.current = false;
    setDraft(value.text);
    setIsEditing(true);
  };

  const commitEdit = () => {
    if (cancelledRef.current) {
      cancelledRef.current = false;
      return;
    }
    const cleaned = draft.trim();
    setIsEditing(false);
    if (cleaned !== value.text) {
      onChange({
        text: cleaned,
        updatedAt: cleaned
          ? new Date().toLocaleTimeString("id-ID", {
              hour: "2-digit",
              minute: "2-digit",
            })
          : null,
      });
      triggerPopup({
        title: cleaned ? "Fokus dipasang" : "Fokus dikosongin",
        message: cleaned || "Catatan fokus udah dibersihin.",
        tone: "pink",
      });
    }
  };

  const cancelEdit = () => {
    cancelledRef.current = true;
    setDraft(value.text);
    setIsEditing(false);
  };

  return (
    <section
      aria-label="Fokus aktivitas saat ini"
      className="animate-soft-enter rounded-3xl bg-gradient-to-r from-[#FF8BB5] via-[#F77EB0] to-[#98BDF7] p-6 text-white shadow-[0_12px_28px_rgba(244,114,182,0.24)]"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <span className="font-hand text-base font-bold text-white/95">
            satu hal aja dulu
          </span>
          <h2 className="font-display text-lg font-bold tracking-wide">
            🎯 Lagi Ngerjain Apa?
          </h2>
        </div>

        {!isEditing && (
          <button
            type="button"
            onClick={startEditing}
            className="min-h-[34px] rounded-full bg-white px-4 py-1 text-xs font-bold text-[#C9366E] shadow-xs transition hover:bg-[#FFF5F9]"
          >
            {value.text ? "Ganti fokus" : "Pasang fokus"}
          </button>
        )}
      </div>

      {isEditing ? (
        <div className="space-y-1.5">
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitEdit}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commitEdit();
              } else if (e.key === "Escape") {
                e.preventDefault();
                cancelEdit();
              }
            }}
            placeholder="Misal: Beresin laporan bab 2..."
            className="min-h-[46px] w-full rounded-2xl border-2 border-white bg-white px-4 py-2.5 text-sm font-semibold text-[#2A3142] placeholder-[#8A7A85] outline-none shadow-sm dark:bg-[#1A1D2B] dark:text-white"
          />
          <p className="px-1 text-[11px] font-medium text-white/95">
            Enter buat simpan, Esc buat batal.
          </p>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={startEditing}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              startEditing();
            }
          }}
          className="min-h-[58px] cursor-pointer rounded-2xl border border-white/35 bg-white/20 px-4 py-3.5 backdrop-blur-xs transition hover:bg-white/30"
        >
          {value.text ? (
            <div>
              <p className="text-base font-bold leading-snug text-white">
                {value.text}
              </p>
              {value.updatedAt && (
                <p className="mt-1 text-[11px] font-medium text-white/90">
                  Dicatet jam {value.updatedAt}
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm font-medium text-white/95">
              Klik di sini kalau mau nulis lagi ngerjain apa sekarang.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function MemoryDrop({
  items,
  indoorSpots,
  onAddIndoorSpot,
  onRemoveIndoorSpot,
  onAdd,
  onToggle,
  onDelete,
  singgahLogs,
  onAddSinggahLog,
  onDeleteSinggahLog,
  triggerPopup,
}: {
  items: MemoryItem[];
  indoorSpots: IndoorSpot[];
  onAddIndoorSpot: (spot: IndoorSpot) => void;
  onRemoveIndoorSpot: (id: string) => void;
  onAdd: (payload: { text: string; spot: string; spotEmoji: string }) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
  singgahLogs: SinggahLog[];
  onAddSinggahLog: (entry: SinggahLog) => void;
  onDeleteSinggahLog: (id: string) => void;
  triggerPopup: (payload: PopupPayload) => void;
}) {
  const [input, setInput] = useState("");
  const [selectedSpot, setSelectedSpot] = useState(
    indoorSpots[0]?.label || "Kamar"
  );
  const [newSpotLabel, setNewSpotLabel] = useState("");
  const [newSpotEmoji, setNewSpotEmoji] = useState("📦");
  const [showSpotManager, setShowSpotManager] = useState(false);

  const [singgahPlace, setSinggahPlace] = useState("");
  const [singgahNote, setSinggahNote] = useState("");
  const [singgahCoords, setSinggahCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    if (
      indoorSpots.length > 0 &&
      !indoorSpots.some((s) => s.label === selectedSpot)
    ) {
      setSelectedSpot(indoorSpots[0].label);
    }
  }, [indoorSpots, selectedSpot]);

  const handleCreateSpot = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = newSpotLabel.trim();
    if (!cleaned) return;
    onAddIndoorSpot({
      id: `spot-${createId()}`,
      label: cleaned,
      emoji: newSpotEmoji.trim() || "📍",
    });
    setSelectedSpot(cleaned);
    setNewSpotLabel("");
    triggerPopup({
      title: "Spot ruangan ditambah",
      message: `${cleaned} siap dipakai buat nyatet barang di rumah.`,
      tone: "pink",
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    const spotObj = indoorSpots.find((s) => s.label === selectedSpot);
    onAdd({
      text: trimmed,
      spot: selectedSpot || "Kamar",
      spotEmoji: spotObj?.emoji || "🏠",
    });
    setInput("");
    setJustAdded(true);
    triggerPopup({
      title: "Titipan kesimpen",
      message: `${trimmed} → ${spotObj?.emoji || "🏠"} ${selectedSpot}`,
      tone: "pink",
    });
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  const handleFetchCoords = () => {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      triggerPopup({
        title: "Lokasi otomatis belum tersedia",
        message: "Tulis aja nama jalan atau tempatnya di kolom di bawah ya.",
        tone: "blue",
      });
      return;
    }
    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsLocating(false);
        setSinggahCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
        triggerPopup({
          title: "Koordinat keambil",
          message: "Titik lokasi sekarang udah ditempel ke catatan singgah.",
          tone: "blue",
        });
      },
      () => {
        setIsLocating(false);
        triggerPopup({
          title: "Lokasi nggak diizinkan",
          message: "Nggak apa-apa, tulis nama tempat atau parkiran aja.",
          tone: "pink",
        });
      },
      { enableHighAccuracy: true, timeout: 7000 }
    );
  };

  const handleAddSinggah = (e: FormEvent) => {
    e.preventDefault();
    const place = singgahPlace.trim();
    const note = singgahNote.trim();
    if (!place && !note && !singgahCoords) return;

    const now = new Date();
    onAddSinggahLog({
      id: createId(),
      place: place || "Titik singgah / parkir",
      note,
      coords: singgahCoords,
      timeStr: getCurrentHHMM(now),
      dateStr: now.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
      }),
    });

    setSinggahPlace("");
    setSinggahNote("");
    setSinggahCoords(null);
    triggerPopup({
      title: "Jejak singgah kesimpen",
      message: place || "Lokasi singgah / parkir udah dicatat.",
      tone: "blue",
    });
  };

  return (
    <div className="space-y-6">
      <section className="animate-soft-enter rounded-3xl border border-[#F5D0DF] bg-[#FFFDF9]/95 p-5 shadow-[0_8px_24px_rgba(244,114,182,0.08)] dark:border-[#3D2B3E] dark:bg-[#1E2132]">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            <span className="font-hand text-base font-bold text-[#D9487B] dark:text-[#FF9EC2]">
              di rumah atau kosan
            </span>
            <h2 className="font-display text-lg font-bold text-[#2A3142] dark:text-[#F7F2F9]">
              🏠 Spot Barang & Ruangan
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-[#6E5D6A] dark:text-[#B5A9BA]">
              Nggak perlu peta buat nyari barang di rumah. Pilih ruangan atau
              spot yang kamu pakai sehari-hari.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {justAdded && (
              <span className="animate-pop-check rounded-full bg-[#FF8FB7] px-3 py-1 text-xs font-bold text-white">
                Tercatat
              </span>
            )}
            <button
              type="button"
              onClick={() => setShowSpotManager((v) => !v)}
              className="min-h-[34px] rounded-full border border-[#F3C6D7] bg-[#FFF4F8] px-3 text-xs font-bold text-[#9D2B58] transition hover:bg-[#FDE4EC] dark:border-[#4A3046] dark:bg-[#2B2031] dark:text-[#FF9EC2]"
            >
              {showSpotManager ? "Selesai atur spot" : "+ Atur spot rumah"}
            </button>
          </div>
        </div>

        {showSpotManager && (
          <div className="mb-4 rounded-2xl border border-[#F3C6D7] bg-[#FFF7FA] p-3.5 dark:border-[#3D2B3E] dark:bg-[#25283C]">
            <p className="mb-2 text-xs font-bold text-[#4A3B46] dark:text-[#E5DCE6]">
              Tambah ruangan / sudut rumahmu sendiri:
            </p>
            <form onSubmit={handleCreateSpot} className="flex gap-2">
              <input
                type="text"
                value={newSpotEmoji}
                onChange={(e) => setNewSpotEmoji(e.target.value)}
                maxLength={4}
                aria-label="Emoji spot"
                className="min-h-[40px] w-14 rounded-xl border border-[#F0C4D5] bg-white text-center text-base outline-none dark:border-[#4A354E] dark:bg-[#1A1D2B]"
              />
              <input
                type="text"
                value={newSpotLabel}
                onChange={(e) => setNewSpotLabel(e.target.value)}
                placeholder="Misal: Lemari baju, Teras, Laci kasur..."
                className="min-h-[40px] flex-1 rounded-xl border border-[#F0C4D5] bg-white px-3 text-xs font-medium text-[#2A3142] placeholder-[#9B8592] outline-none focus:border-[#EC4899] dark:border-[#4A354E] dark:bg-[#1A1D2B] dark:text-white"
              />
              <button
                type="submit"
                data-sound="save"
                disabled={!newSpotLabel.trim()}
                className="min-h-[40px] rounded-xl bg-[#EC4899] px-3.5 text-xs font-bold text-white transition hover:bg-[#DB2777] disabled:opacity-40"
              >
                Simpan
              </button>
            </form>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {indoorSpots.map((spot) => (
                <span
                  key={spot.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#F3C6D7] bg-white px-3 py-1 text-xs font-semibold text-[#3E323B] dark:border-[#3D2B3E] dark:bg-[#1A1D2B] dark:text-[#E2D8E6]"
                >
                  <span>{spot.emoji}</span>
                  <span>{spot.label}</span>
                  {indoorSpots.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onRemoveIndoorSpot(spot.id)}
                      aria-label={`Hapus spot ${spot.label}`}
                      className="ml-0.5 text-[11px] text-[#9E8A96] hover:text-[#BE185D]"
                    >
                      ✕
                    </button>
                  )}
                </span>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {indoorSpots.map((spot) => {
              const active = selectedSpot === spot.label;
              return (
                <button
                  key={spot.id}
                  type="button"
                  onClick={() => setSelectedSpot(spot.label)}
                  className={`min-h-[36px] rounded-full px-3.5 py-1 text-xs font-bold transition ${
                    active
                      ? "bg-[#EC4899] text-white shadow-2xs"
                      : "border border-[#F3D3DF] bg-white text-[#5D4D58] hover:bg-[#FFF0F6] dark:border-[#3D2B3E] dark:bg-[#25283C] dark:text-[#C5B9CA]"
                  }`}
                >
                  {spot.emoji} {spot.label}
                </button>
              );
            })}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={`Taruh apa di ${selectedSpot.toLowerCase()}? Misal: kunci motor, kacamata...`}
              className="min-h-[44px] flex-1 rounded-2xl border border-[#F0C8D8] bg-white px-4 text-sm font-medium text-[#2A3142] placeholder-[#9B8592] outline-none transition focus:border-[#EC4899] dark:border-[#4A354E] dark:bg-[#1A1D2B] dark:text-white dark:placeholder-[#8E8195]"
            />
            <button
              type="submit"
              data-sound="save"
              disabled={!input.trim()}
              className="min-h-[44px] shrink-0 rounded-2xl bg-gradient-to-r from-[#FF8FB7] to-[#F472B6] px-4 text-sm font-bold text-white shadow-xs transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Catat
            </button>
          </div>
        </form>

        {items.length > 0 ? (
          <ul className="mt-4 space-y-2.5">
            {items.map((item) => (
              <li
                key={item.id}
                className={`animate-soft-enter flex items-center gap-3 rounded-2xl border px-3.5 py-3 transition ${
                  item.done
                    ? "border-[#EAE2E6] bg-[#FAF8F9] opacity-65 dark:border-[#2E3245] dark:bg-[#232638]"
                    : "border-[#F6D6E2] bg-[#FFF9FB] dark:border-[#3D2B3E] dark:bg-[#25283C]"
                }`}
              >
                <button
                  type="button"
                  data-sound="check"
                  onClick={() => {
                    onToggle(item.id);
                    if (!item.done) {
                      triggerPopup({
                        title: "Udah ketemu",
                        message: item.text,
                        tone: "pink",
                      });
                    }
                  }}
                  aria-label={
                    item.done
                      ? `Batalkan ${item.text}`
                      : `Tandai ${item.text} ketemu`
                  }
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold transition ${
                    item.done
                      ? "animate-pop-check border-[#5CA4EA] bg-[#5CA4EA] text-white"
                      : "border-[#F29EC0] bg-white hover:border-[#EC4899] dark:bg-[#1A1D2B]"
                  }`}
                >
                  {item.done ? "✓" : ""}
                </button>

                <div
                  onClick={() => onToggle(item.id)}
                  className="min-w-0 flex-1 cursor-pointer select-none"
                >
                  <span
                    className={`block text-sm leading-snug ${
                      item.done
                        ? "text-[#7D757B] line-through"
                        : "font-semibold text-[#2A3142] dark:text-[#F4EFF6]"
                    }`}
                  >
                    {item.text}
                  </span>
                  {item.spot && (
                    <span className="mt-1 inline-block rounded-full bg-[#FDE8F0] px-2.5 py-0.5 text-[11px] font-bold text-[#A62958] dark:bg-[#342336] dark:text-[#FF9EC2]">
                      {item.spotEmoji || "🏠"} {item.spot}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  data-sound="delete"
                  onClick={() => {
                    onDelete(item.id);
                    triggerPopup({ title: "Catatan dihapus", tone: "pink" });
                  }}
                  aria-label={`Hapus ${item.text}`}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold text-[#8E7D87] transition hover:bg-[#FDE4EC] hover:text-[#BE185D] dark:hover:bg-[#3A2336]"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 rounded-2xl border border-dashed border-[#F3D2DF] bg-[#FFF9FB] px-4 py-3.5 text-center text-xs font-medium text-[#7C6B77] dark:border-[#3D2B3E] dark:bg-[#25283C] dark:text-[#B5A9BA]">
            Baru naruh kunci, charger, atau kacamata? Tulis di atas biar nggak
            muter nyari.
          </p>
        )}
      </section>

      <section className="animate-soft-enter rounded-3xl border border-[#C6E0F7] bg-[#F6FAFF]/95 p-5 shadow-[0_8px_24px_rgba(92,164,234,0.08)] dark:border-[#2B3D56] dark:bg-[#1E2132]">
        <div className="mb-3">
          <span className="font-hand text-base font-bold text-[#2F6FA8] dark:text-[#8BC2F5]">
            pas di jalan atau mampir
          </span>
          <h2 className="font-display text-lg font-bold text-[#2A3142] dark:text-[#F7F2F9]">
            🛣️ Jejak Singgah & Parkiran
          </h2>
          <p className="mt-0.5 text-xs leading-relaxed text-[#5C667E] dark:text-[#B5A9BA]">
            Nggak harus buka peta berat—cukup tulis di mana kamu parkir atau
            singgah terakhir. Koordinat cuma diambil kalau kamu mau.
          </p>
        </div>

        <form onSubmit={handleAddSinggah} className="space-y-2.5">
          <input
            type="text"
            value={singgahPlace}
            onChange={(e) => setSinggahPlace(e.target.value)}
            placeholder="Tempat / jalan singgah (misal: Warung kopi depan, Parkiran lab...)"
            className="min-h-[42px] w-full rounded-2xl border border-[#C7DFF5] bg-white px-3.5 text-sm font-medium text-[#2A3142] placeholder-[#8693A8] outline-none focus:border-[#5CA4EA] dark:border-[#375070] dark:bg-[#1A1D2B] dark:text-white"
          />

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={singgahNote}
              onChange={(e) => setSinggahNote(e.target.value)}
              placeholder="Catatan singkat (misal: motor dekat tiang lampu)"
              className="min-h-[40px] min-w-[200px] flex-1 rounded-2xl border border-[#C7DFF5] bg-white px-3.5 text-xs font-medium text-[#2A3142] placeholder-[#8693A8] outline-none focus:border-[#5CA4EA] dark:border-[#375070] dark:bg-[#1A1D2B] dark:text-white"
            />

            <button
              type="button"
              onClick={handleFetchCoords}
              disabled={isLocating}
              className="min-h-[40px] rounded-2xl border border-[#B9DCF8] bg-[#EBF5FF] px-3 text-xs font-bold text-[#235280] transition hover:bg-[#DCEEFF] disabled:opacity-50 dark:border-[#2E4460] dark:bg-[#223047] dark:text-[#BAE0FF]"
            >
              {isLocating ? "Mengambil..." : "📍 Titik koordinat"}
            </button>

            <button
              type="submit"
              data-sound="save"
              disabled={
                !singgahPlace.trim() && !singgahNote.trim() && !singgahCoords
              }
              className="min-h-[40px] rounded-2xl bg-[#5CA4EA] px-4 text-xs font-bold text-white transition hover:bg-[#4692DF] disabled:opacity-45"
            >
              Simpan jejak
            </button>
          </div>

          {singgahCoords && (
            <div className="flex items-center justify-between rounded-xl bg-[#E8F3FE] px-3 py-1.5 text-[11px] font-semibold text-[#235280] dark:bg-[#223047] dark:text-[#BAE0FF]">
              <span>
                Koordinat: {singgahCoords.lat}, {singgahCoords.lng}
              </span>
              <button
                type="button"
                onClick={() => setSinggahCoords(null)}
                className="text-xs font-bold hover:underline"
              >
                Lepas
              </button>
            </div>
          )}
        </form>

        {singgahLogs.length > 0 && (
          <ul className="mt-4 space-y-2">
            {singgahLogs.slice(0, 5).map((log) => (
              <li
                key={log.id}
                className="flex items-start justify-between gap-2.5 rounded-2xl border border-[#D4E7F8] bg-white px-3.5 py-2.5 dark:border-[#2E4460] dark:bg-[#24293D]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-[#2A3142] dark:text-[#F7F2F9]">
                      {log.place}
                    </span>
                    <span className="rounded-full bg-[#EEF7FF] px-2 py-0.5 text-[10px] font-bold text-[#245482] dark:bg-[#1E2E46] dark:text-[#9CCBF4]">
                      {log.dateStr} • {log.timeStr}
                    </span>
                  </div>
                  {log.note && (
                    <p className="mt-0.5 text-xs text-[#5C667E] dark:text-[#B5A9BA]">
                      {log.note}
                    </p>
                  )}
                  {log.coords && (
                    <a
                      href={`https://www.google.com/maps?q=${log.coords.lat},${log.coords.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-block text-[11px] font-bold text-[#2563EB] underline-offset-2 hover:underline dark:text-[#7AB8F5]"
                    >
                      Buka di peta ({log.coords.lat}, {log.coords.lng}) ↗
                    </a>
                  )}
                </div>

                <button
                  type="button"
                  data-sound="delete"
                  onClick={() => onDeleteSinggahLog(log.id)}
                  aria-label="Hapus jejak singgah"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-[#8A94A8] hover:bg-[#EEF7FF] hover:text-[#235280]"
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function DailyChillTarget({
  value,
  onChange,
  triggerPopup,
}: {
  value: DailyTarget;
  onChange: (next: DailyTarget) => void;
  triggerPopup: (payload: PopupPayload) => void;
}) {
  const [draft, setDraft] = useState(value.text);

  useEffect(() => {
    setDraft(value.text);
  }, [value.text]);

  const handleSaveText = () => {
    const trimmed = draft.trim();
    if (trimmed !== value.text) {
      onChange({
        ...value,
        dateKey: getTodayKey(),
        text: trimmed,
        done: trimmed ? value.done : false,
      });
      if (trimmed) {
        triggerPopup({
          title: "Target hari ini dipasang",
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
      dateKey: getTodayKey(),
      done: nextDone,
    });
    if (nextDone) {
      triggerPopup({
        title: "Target hari ini kelar",
        message: `Mantap, "${value.text}" berhasil selesai.`,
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
      title: nextLow ? "Mode lowbat aktif" : "Mode normal aktif",
      message: nextLow
        ? "Santai aja hari ini, cukup 1 hal paling ringan."
        : "Siap jalanin target harianmu.",
      tone: nextLow ? "pink" : "blue",
    });
  };

  return (
    <section
      aria-label="Target santai hari ini"
      className={`animate-soft-enter rounded-3xl border p-5 shadow-[0_8px_24px_rgba(92,164,234,0.1)] transition-colors ${
        value.lowEnergy
          ? "border-[#F48FB1] bg-gradient-to-br from-[#FFF4F8] to-[#FFFDF9] dark:border-[#53354E] dark:from-[#2C2032] dark:to-[#1E2132]"
          : "border-[#B9DCF8] bg-gradient-to-br from-[#EFF7FF] to-[#FFFDF9] dark:border-[#2B3D56] dark:from-[#1D273B] dark:to-[#1E2132]"
      }`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-hand text-base font-bold text-[#2F6FA8] dark:text-[#8BC2F5]">
            pelan-pelan aja
          </span>
          <h2 className="font-display text-lg font-bold text-[#2A3142] dark:text-[#F7F2F9]">
            🌿 Target Santai Hari Ini
          </h2>
        </div>

        <button
          type="button"
          onClick={toggleLowEnergy}
          aria-pressed={value.lowEnergy}
          className={`min-h-[34px] rounded-full px-3.5 py-1 text-xs font-bold transition ${
            value.lowEnergy
              ? "bg-[#EC4899] text-white shadow-xs"
              : "bg-[#DCEEFF] text-[#235280] hover:bg-[#C7E3FC] dark:bg-[#253650] dark:text-[#9CCBF4]"
          }`}
        >
          {value.lowEnergy ? "🪫 Lagi Lowbat: ON" : "🔋 Mode Lowbat"}
        </button>
      </div>

      <p className="mb-3.5 text-xs leading-relaxed text-[#525D75] dark:text-[#B5A9BA]">
        {value.lowEnergy
          ? "Lagi capek atau mager? Pasang 1 hal paling ringan aja. Beres syukur, belum juga nggak apa-apa."
          : "Cukup 1 target utama biar hari ini tetep jalan tanpa bikin kepala penuh."}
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
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 text-base font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${
            value.done
              ? "animate-pop-check border-[#5CA4EA] bg-[#5CA4EA] text-white"
              : "border-[#94C2EC] bg-white text-transparent hover:border-[#EC4899] dark:border-[#375070] dark:bg-[#1A1D2B]"
          }`}
        >
          ✓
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
          className={`min-h-[44px] flex-1 rounded-2xl border bg-white px-4 text-sm outline-none transition dark:bg-[#1A1D2B] ${
            value.done
              ? "border-[#B9DCF8] text-[#7A8499] line-through dark:border-[#2E4460]"
              : "border-[#CFE6FA] font-semibold text-[#2A3142] focus:border-[#5CA4EA] dark:border-[#375070] dark:text-white"
          }`}
        />
      </div>

      {value.done && value.text.trim() && (
        <p className="mt-3 text-xs font-bold text-[#2563EB] dark:text-[#7AB8F5]">
          🎉 Target hari ini udah kelar.
        </p>
      )}
    </section>
  );
}

function QuickExitChecklist({
  data,
  onToggleItem,
  onResetSituation,
  onAddItem,
  onDeleteItem,
  triggerPopup,
}: {
  data: SituationChecklists;
  onToggleItem: (situation: SituationKey, id: string) => void;
  onResetSituation: (situation: SituationKey) => void;
  onAddItem: (situation: SituationKey, label: string) => void;
  onDeleteItem: (situation: SituationKey, id: string) => void;
  triggerPopup: (payload: PopupPayload) => void;
}) {
  const [activeTab, setActiveTab] = useState<SituationKey>("Keluar Rumah");
  const [newLabel, setNewLabel] = useState("");

  const currentList = data[activeTab] || [];
  const checkedCount = currentList.filter((item) => item.checked).length;
  const totalCount = currentList.length;
  const isAllSafe = totalCount > 0 && checkedCount === totalCount;

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newLabel.trim();
    if (!trimmed) return;
    onAddItem(activeTab, trimmed);
    setNewLabel("");
    triggerPopup({
      title: "Barang ditambahin",
      message: `${trimmed} masuk daftar ${activeTab}.`,
      tone: "blue",
    });
  };

  const handleCheckClick = (id: string) => {
    const targetItem = currentList.find((i) => i.id === id);
    if (!targetItem) return;

    const nextCheckedCount = currentList.filter((item) =>
      item.id === id ? !item.checked : item.checked
    ).length;

    onToggleItem(activeTab, id);

    if (
      !targetItem.checked &&
      nextCheckedCount === totalCount &&
      totalCount > 0
    ) {
      triggerPopup({
        title: `Semua aman (${activeTab})`,
        message: "Semua barang udah dicek. Siap jalan.",
        tone: "celebrate",
        celebrate: true,
      });
    } else if (!targetItem.checked) {
      triggerPopup({
        title: "Udah dicek",
        message: `${targetItem.label} aman.`,
        tone: "blue",
      });
    }
  };

  return (
    <section
      aria-label="Cek sebelum cabut"
      className="animate-soft-enter rounded-3xl border border-[#B9DCF8] bg-[#FFFDF9] p-5 shadow-[0_8px_24px_rgba(92,164,234,0.1)] dark:border-[#2B3D56] dark:bg-[#1E2132]"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <span className="font-hand text-base font-bold text-[#2F6FA8] dark:text-[#8BC2F5]">
            sebelum nutup pintu
          </span>
          <h2 className="font-display text-lg font-bold text-[#2A3142] dark:text-[#F7F2F9]">
            🎒 Cek Sebelum Cabut
          </h2>
          <p className="text-xs text-[#606B85] dark:text-[#B5A9BA]">
            Biar nggak balik lagi gara-gara barang kelupaan
          </p>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
            isAllSafe
              ? "animate-pop-check bg-[#5CA4EA] text-white"
              : "bg-[#FDE4EC] text-[#B82E62] dark:bg-[#342336] dark:text-[#FF9EC2]"
          }`}
        >
          {checkedCount}/{totalCount} aman
        </span>
      </div>

      <div className="mb-4 grid grid-cols-3 gap-1.5 rounded-2xl bg-[#EEF6FD] p-1.5 dark:bg-[#25283C]">
        {SITUATIONS.map((situation) => {
          const active = activeTab === situation;
          return (
            <button
              key={situation}
              type="button"
              onClick={() => setActiveTab(situation)}
              className={`min-h-[38px] rounded-xl px-2 py-1.5 text-xs font-bold transition ${
                active
                  ? "bg-gradient-to-r from-[#FF8FB7] to-[#7AB8F5] text-white shadow-xs"
                  : "text-[#58657E] hover:text-[#2A3142] dark:text-[#B5A9BA] dark:hover:text-white"
              }`}
            >
              {situation}
            </button>
          );
        })}
      </div>

      <ul className="space-y-2.5">
        {currentList.map((item) => (
          <li
            key={item.id}
            className={`flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 transition-all ${
              item.checked
                ? "border-[#9CCBF4] bg-[#EDF6FF] dark:border-[#2E4460] dark:bg-[#223047]"
                : "border-[#FAD6E3] bg-[#FFF9FB] dark:border-[#3D2B3E] dark:bg-[#26293D]"
            }`}
          >
            <button
              type="button"
              data-sound="check"
              onClick={() => handleCheckClick(item.id)}
              aria-label={`Cek ${item.label}`}
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 text-xs font-bold transition ${
                item.checked
                  ? "animate-pop-check border-[#5CA4EA] bg-[#5CA4EA] text-white"
                  : "border-[#F29EC0] bg-white hover:border-[#EC4899] dark:bg-[#1A1D2B]"
              }`}
            >
              {item.checked ? "✓" : ""}
            </button>

            <span
              onClick={() => handleCheckClick(item.id)}
              className={`flex-1 cursor-pointer select-none text-sm transition ${
                item.checked
                  ? "font-bold text-[#22517D] dark:text-[#BAE0FF]"
                  : "font-semibold text-[#3B2D38] dark:text-[#F4EFF6]"
              }`}
            >
              {item.label}
            </span>

            <button
              type="button"
              data-sound="delete"
              onClick={() => onDeleteItem(activeTab, item.id)}
              aria-label={`Hapus ${item.label}`}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-[#9B8D96] transition hover:bg-[#FDE4EC] hover:text-[#BE185D] dark:hover:bg-[#3A2336]"
            >
              ✕
            </button>
          </li>
        ))}
      </ul>

      <form onSubmit={handleAdd} className="mt-3.5 flex gap-2">
        <input
          type="text"
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          placeholder={`Tambah barang buat ${activeTab.toLowerCase()}...`}
          className="min-h-[40px] flex-1 rounded-xl border border-[#DCEBF9] bg-[#F7FBFF] px-3.5 text-xs font-medium text-[#2A3142] placeholder-[#8E828B] outline-none focus:border-[#5CA4EA] focus:bg-white dark:border-[#375070] dark:bg-[#1A1D2B] dark:text-white dark:placeholder-[#8E8195]"
        />
        <button
          type="submit"
          data-sound="save"
          disabled={!newLabel.trim()}
          className="min-h-[40px] rounded-xl bg-[#5CA4EA] px-4 text-xs font-bold text-white transition hover:bg-[#4692DF] disabled:opacity-45"
        >
          + Tambah
        </button>
      </form>

      <div className="mt-3.5 flex justify-end">
        <button
          type="button"
          data-sound="delete"
          onClick={() => {
            onResetSituation(activeTab);
            triggerPopup({
              title: "Ceklis direset",
              message: `Daftar ${activeTab} siap dipakai lagi.`,
              tone: "pink",
            });
          }}
          disabled={checkedCount === 0}
          className="min-h-[36px] rounded-xl border border-[#F5B5CC] bg-[#FFF0F6] px-3.5 py-1.5 text-xs font-bold text-[#B82E62] transition hover:bg-[#FDE4EC] disabled:cursor-not-allowed disabled:opacity-40 dark:border-[#4D324D] dark:bg-[#342336] dark:text-[#FF9EC2]"
        >
          🔄 Reset ({activeTab})
        </button>
      </div>
    </section>
  );
}

function AntiSinkVault({
  items,
  onAdd,
  onToggleArchive,
  onDelete,
  triggerPopup,
}: {
  items: VaultItem[];
  onAdd: (payload: { title: string; content: string; tag: VaultTag }) => void;
  onToggleArchive: (id: string) => void;
  onDelete: (id: string) => void;
  triggerPopup: (payload: PopupPayload) => void;
}) {
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [selectedTag, setSelectedTag] = useState<VaultTag>("Penting");

  const [searchQuery, setSearchQuery] = useState("");
  const [filterTag, setFilterTag] = useState<string>("Semua");
  const [showArchived, setShowArchived] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const archivedCount = useMemo(
    () => items.filter((item) => item.archived).length,
    [items]
  );

  const filteredItems = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (item.archived !== showArchived) return false;
      if (filterTag !== "Semua" && item.tag !== filterTag) return false;
      if (!keyword) return true;
      return (
        item.title.toLowerCase().includes(keyword) ||
        item.content.toLowerCase().includes(keyword)
      );
    });
  }, [items, showArchived, filterTag, searchQuery]);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const trimmedContent = content.trim();
    if (!trimmedContent) return;

    const finalTitle = title.trim() || buildFallbackTitle(trimmedContent);

    onAdd({
      title: finalTitle,
      content: trimmedContent,
      tag: selectedTag,
    });

    triggerPopup({
      title: "Kesimpen di brankas",
      message: `${finalTitle} aman biar nggak kelelep.`,
      tone: "pink",
    });

    setTitle("");
    setContent("");
    setSelectedTag("Penting");
    setShowArchived(false);
    setIsComposerOpen(false);
  };

  const handleCopy = async (item: VaultItem) => {
    const success = await copyTextSafe(item.content);
    if (success) {
      setCopiedId(item.id);
      triggerPopup({
        title: "Udah kesalin",
        message: item.title,
        tone: "blue",
      });
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === item.id ? null : prev));
      }, 1800);
    }
  };

  return (
    <section
      aria-label="Brankas catatan"
      className="animate-soft-enter rounded-3xl border border-[#F5D0DF] bg-[#FFFDF9] p-5 shadow-[0_8px_24px_rgba(244,114,182,0.1)] dark:border-[#3D2B3E] dark:bg-[#1E2132]"
    >
      <div className="mb-4 flex items-start justify-between gap-2">
        <div>
          <span className="font-hand text-base font-bold text-[#D9487B] dark:text-[#FF9EC2]">
            nggak bakal tenggelam
          </span>
          <h2 className="font-display text-lg font-bold text-[#2A3142] dark:text-[#F7F2F9]">
            🔐 Brankas Catatan
          </h2>
          <p className="text-xs text-[#6E5D6A] dark:text-[#B5A9BA]">
            Simpan chat penting, resep, modul, atau link biar gampang dicari lagi
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsComposerOpen((prev) => !prev)}
          className="min-h-[38px] shrink-0 rounded-2xl bg-gradient-to-r from-[#FF8FB7] to-[#7AB8F5] px-4 py-1.5 text-xs font-bold text-white shadow-xs transition hover:brightness-105"
        >
          {isComposerOpen ? "Tutup" : "+ Simpan baru"}
        </button>
      </div>

      {isComposerOpen && (
        <form
          onSubmit={handleSave}
          className="animate-soft-enter mb-4 space-y-2.5 rounded-2xl border border-[#B9DCF8] bg-[#F2F8FF] p-4 dark:border-[#2E4460] dark:bg-[#232F44]"
        >
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul singkat (opsional, otomatis keisi kalau kosong)"
            className="min-h-[42px] w-full rounded-xl border border-[#B9DCF8] bg-white px-3.5 text-xs font-semibold text-[#2A3142] placeholder-[#8590A6] outline-none focus:border-[#5CA4EA] dark:border-[#375070] dark:bg-[#1A1D2B] dark:text-white"
          />

          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Tempel potongan chat, resep masakan, link materi, atau catatan..."
            className="w-full rounded-xl border border-[#B9DCF8] bg-white p-3 text-sm leading-relaxed text-[#2A3142] placeholder-[#8590A6] outline-none focus:border-[#5CA4EA] dark:border-[#375070] dark:bg-[#1A1D2B] dark:text-white"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {VAULT_TAGS.map((tag) => {
                const active = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSelectedTag(tag)}
                    className={`min-h-[32px] rounded-full border px-3 text-xs font-bold transition ${
                      active
                        ? `${TAG_STYLES[tag]} ring-2 ring-[#2A3142]/20`
                        : "border-[#DCE6F2] bg-white text-[#5C667E] dark:border-[#375070] dark:bg-[#1A1D2B] dark:text-[#B5A9BA]"
                    }`}
                  >
                    {TAG_LABELS[tag]}
                  </button>
                );
              })}
            </div>

            <button
              type="submit"
              data-sound="save"
              disabled={!content.trim()}
              className="min-h-[38px] rounded-xl bg-[#EC4899] px-4 text-xs font-bold text-white transition hover:bg-[#DB2777] disabled:opacity-45"
            >
              Simpan
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2.5">
        <div className="relative">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari judul, isi chat, resep, atau link..."
            className="min-h-[42px] w-full rounded-2xl border border-[#F5D0DF] bg-[#FFF9FB] pl-9 pr-3.5 text-sm font-medium text-[#2A3142] placeholder-[#8E808A] outline-none focus:border-[#EC4899] focus:bg-white dark:border-[#4A354E] dark:bg-[#1A1D2B] dark:text-white dark:placeholder-[#8E8195]"
          />
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs">
            🔍
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {["Semua", ...VAULT_TAGS].map((tag) => {
              const active = filterTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setFilterTag(tag)}
                  className={`min-h-[30px] rounded-full px-3 py-1 text-xs font-bold transition ${
                    active
                      ? "bg-[#2A3142] text-white dark:bg-[#EC4899]"
                      : "bg-[#F8ECF2] text-[#6B5864] hover:bg-[#F3DCE7] dark:bg-[#2A2D42] dark:text-[#B5A9BA]"
                  }`}
                >
                  {tag === "Semua" ? "Semua" : TAG_LABELS[tag as VaultTag]}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowArchived((prev) => !prev)}
            className={`min-h-[30px] shrink-0 rounded-full border px-3 py-1 text-xs font-bold transition ${
              showArchived
                ? "border-[#5CA4EA] bg-[#5CA4EA] text-white"
                : "border-[#DCEBF9] bg-[#EEF7FF] text-[#245482] dark:border-[#375070] dark:bg-[#253650] dark:text-[#9CCBF4]"
            }`}
          >
            {showArchived ? "Lihat aktif" : `📦 Arsip (${archivedCount})`}
          </button>
        </div>
      </div>

      {filteredItems.length > 0 ? (
        <div className="mt-4 space-y-3">
          {filteredItems.map((item) => {
            const isCopied = copiedId === item.id;
            return (
              <article
                key={item.id}
                className="animate-soft-enter rounded-2xl border border-[#F5DCE6] bg-[#FFFDFB] p-4 transition hover:border-[#9CCBF4] dark:border-[#3D2B3E] dark:bg-[#25283C]"
              >
                <div className="mb-1.5 flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold leading-snug text-[#2A3142] dark:text-[#F7F2F9]">
                    {item.title}
                  </h3>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${TAG_STYLES[item.tag]}`}
                  >
                    {TAG_LABELS[item.tag]}
                  </span>
                </div>

                <p className="whitespace-pre-wrap break-words rounded-xl border border-[#EEF2F7] bg-white p-3 text-xs leading-relaxed text-[#38323A] dark:border-[#343850] dark:bg-[#1A1D2B] dark:text-[#E2D8E6]">
                  {item.content}
                </p>

                <div className="mt-3 flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    data-sound="check"
                    onClick={() => handleCopy(item)}
                    className={`min-h-[34px] rounded-xl px-3.5 py-1 text-xs font-bold transition ${
                      isCopied
                        ? "animate-pop-check bg-[#5CA4EA] text-white"
                        : "bg-[#FF8FB7] text-white hover:bg-[#F472B6]"
                    }`}
                  >
                    {isCopied ? "✅ Tersalin" : "📋 Salin"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onToggleArchive(item.id);
                      triggerPopup({
                        title: item.archived
                          ? "Catatan dipulihkan"
                          : "Dipindah ke arsip",
                        message: item.title,
                        tone: "blue",
                      });
                    }}
                    className="min-h-[34px] rounded-xl border border-[#DCEBF9] bg-[#EEF7FF] px-3 py-1 text-xs font-bold text-[#245482] transition hover:bg-[#DCEEFF] dark:border-[#375070] dark:bg-[#253650] dark:text-[#9CCBF4]"
                  >
                    {item.archived ? "Pulihkan" : "Arsip"}
                  </button>

                  <button
                    type="button"
                    data-sound="delete"
                    onClick={() => {
                      onDelete(item.id);
                      triggerPopup({
                        title: "Catatan dihapus",
                        tone: "pink",
                      });
                    }}
                    className="min-h-[34px] rounded-xl px-2.5 py-1 text-xs font-bold text-[#BE185D] transition hover:bg-[#FDE4EC] dark:text-[#FF8FB7] dark:hover:bg-[#3A2336]"
                  >
                    Hapus
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-[#F3C6D7] bg-[#FFF9FB] px-4 py-6 text-center dark:border-[#3D2B3E] dark:bg-[#25283C]">
          <p className="text-xs font-semibold text-[#7C6B77] dark:text-[#B5A9BA]">
            {showArchived
              ? "Folder arsip masih kosong"
              : searchQuery || filterTag !== "Semua"
                ? "Nggak ketemu catatan yang cocok nih"
                : "Brankas masih kosong. Simpan pesan atau link penting biar nggak kelelep."}
          </p>
        </div>
      )}
    </section>
  );
}

function ReminderPanel({
  reminders,
  setReminders,
  customSounds,
  nowDate,
  onTestAlarm,
  onGoToVoiceStudio,
  triggerPopup,
}: {
  reminders: ReminderItem[];
  setReminders: (
    value: ReminderItem[] | ((prev: ReminderItem[]) => ReminderItem[])
  ) => void;
  customSounds: CustomSound[];
  nowDate: Date | null;
  onTestAlarm: (rem: Partial<ReminderItem>) => void;
  onGoToVoiceStudio?: () => void;
  triggerPopup: (payload: PopupPayload) => void;
}) {
  const normalizedReminders = reminders.map((r) => normalizeReminder(r));

  const [isFormOpen, setIsFormOpen] = useState(true);
  const [label, setLabel] = useState("");
  const [time, setTime] = useState("07:30");
  const [situation, setSituation] = useState<SituationKey>("Berangkat");
  const [selectedDays, setSelectedDays] = useState<number[]>([]);
  const [preAlertMinutes, setPreAlertMinutes] = useState(10);
  const [ringtone, setRingtone] = useState("pastel");
  const [customSoundId, setCustomSoundId] = useState("");
  const [note, setNote] = useState("");
  const [strictCheck, setStrictCheck] = useState(true);
  const [voiceAlert, setVoiceAlert] = useState(true);

  const createQuickPreset = (
    presetLabel: string,
    targetTime: string,
    presetSituation: SituationKey,
    presetDays: number[],
    presetPreAlert: number
  ) => {
    const newItem = normalizeReminder({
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
      customSoundId: null,
      note: "",
      strictCheck: true,
      voiceAlert: true,
      snoozeTargetTime: null,
    });

    setReminders((prev) => [newItem, ...prev.map((p) => normalizeReminder(p))]);
    triggerPopup({
      title: `Alarm ${targetTime} aktif`,
      message: `${presetLabel} (${presetSituation})`,
      tone: "pink",
    });
  };

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = label.trim() || `Pengingat ${situation}`;
    const newItem = normalizeReminder({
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
      customSoundId: customSoundId || null,
      note: note.trim(),
      strictCheck,
      voiceAlert,
      snoozeTargetTime: null,
    });

    setReminders((prev) => [newItem, ...prev.map((p) => normalizeReminder(p))]);
    triggerPopup({
      title: `Alarm ${time} dipasang`,
      message: `${cleaned}${
        preAlertMinutes > 0 ? ` • Ingatin -${preAlertMinutes} mnt` : ""
      }`,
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
    const found = normalizedReminders.find((r) => r.id === id);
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
    if (found) {
      triggerPopup({
        title: !found.enabled
          ? `Alarm ${found.time} aktif`
          : `Alarm ${found.time} dimatiin`,
        message: found.label,
        tone: !found.enabled ? "pink" : "blue",
      });
    }
  };

  const deleteReminder = (id: string) => {
    setReminders((prev) => prev.filter((item) => item.id !== id));
    triggerPopup({ title: "Alarm dihapus", tone: "pink" });
  };

  const liveClockString = nowDate
    ? nowDate.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "--:--:--";

  return (
    <section
      aria-label="Smart Alarm dan Pengingat Berangkat"
      className="animate-soft-enter rounded-3xl border border-[#F5D0DF] bg-[#FFFDF9] p-5 shadow-[0_10px_28px_rgba(244,114,182,0.1)] dark:border-[#3D2B3E] dark:bg-[#1E2132]"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="font-hand text-base font-bold text-[#D9487B] dark:text-[#FF9EC2]">
            biar nggak telat & lupa barang
          </span>
          <div className="flex items-center gap-2">
            <h2 className="font-display text-lg font-bold text-[#2A3142] dark:text-[#F7F2F9]">
              ⏰ Smart Alarm & Pengingat
            </h2>
            <span className="rounded-full bg-[#FDE4EC] px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#B82E62] dark:bg-[#342336] dark:text-[#FF9EC2]">
              {liveClockString}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-sound="none"
            onClick={() =>
              onTestAlarm(
                normalizedReminders[0] || {
                  id: "test",
                  label: "Waktunya Berangkat!",
                  time: nowDate ? getCurrentHHMM(nowDate) : "07:15",
                  situation: "Berangkat",
                  ringtone,
                  customSoundId: customSoundId || null,
                  note: note.trim(),
                  strictCheck,
                  voiceAlert,
                }
              )
            }
            className="min-h-[34px] rounded-full bg-gradient-to-r from-[#FF8FB7] to-[#F472B6] px-3.5 py-1 text-xs font-bold text-white shadow-xs transition hover:brightness-105"
          >
            🔔 Tes alarm
          </button>

          <button
            type="button"
            onClick={() => setIsFormOpen((v) => !v)}
            className="min-h-[34px] rounded-full border border-[#F5C6D6] bg-[#FFF5F9] px-3 py-1 text-xs font-bold text-[#B82E62] dark:border-[#4A3046] dark:bg-[#2B2031] dark:text-[#FF9EC2]"
          >
            {isFormOpen ? "Sembunyiin" : "+ Baru"}
          </button>
        </div>
      </div>

      <div className="mb-4">
        <p className="mb-1.5 text-[11px] font-bold text-[#7A6271] dark:text-[#B5A9BA]">
          Pasang cepet:
        </p>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            data-sound="save"
            onClick={() =>
              createQuickPreset(
                "Tes Alarm 1 Menit",
                formatFutureHHMM(1),
                "Keluar Rumah",
                [],
                0
              )
            }
            className="rounded-full border border-[#F8BBD0] bg-[#FFF0F6] px-3 py-1 text-[11px] font-bold text-[#B82E62] transition hover:bg-[#FDE4EC] dark:border-[#4A3046] dark:bg-[#342336] dark:text-[#FF9EC2]"
          >
            ⚡ +1 Menit (Tes)
          </button>

          <button
            type="button"
            data-sound="save"
            onClick={() =>
              createQuickPreset(
                "Jeda Istirahat 15 Menit",
                formatFutureHHMM(15),
                "Keluar Rumah",
                [],
                0
              )
            }
            className="rounded-full border border-[#B9DCF8] bg-[#EEF7FF] px-3 py-1 text-[11px] font-bold text-[#245482] transition hover:bg-[#DCEEFF] dark:border-[#2E4460] dark:bg-[#233147] dark:text-[#BAE0FF]"
          >
            ⏱️ +15 Menit
          </button>

          <button
            type="button"
            data-sound="save"
            onClick={() =>
              createQuickPreset(
                "Siap-Siap 30 Menit Lagi",
                formatFutureHHMM(30),
                "Berangkat",
                [],
                5
              )
            }
            className="rounded-full border border-[#B9DCF8] bg-[#EEF7FF] px-3 py-1 text-[11px] font-bold text-[#245482] transition hover:bg-[#DCEEFF] dark:border-[#2E4460] dark:bg-[#233147] dark:text-[#BAE0FF]"
          >
            ⏱️ +30 Menit
          </button>

          <button
            type="button"
            data-sound="save"
            onClick={() =>
              createQuickPreset(
                "Berangkat Kuliah Pagi",
                "07:00",
                "Berangkat",
                [1, 2, 3, 4, 5],
                10
              )
            }
            className="rounded-full border border-[#F8BBD0] bg-[#FFF0F6] px-3 py-1 text-[11px] font-bold text-[#B82E62] transition hover:bg-[#FDE4EC] dark:border-[#4A3046] dark:bg-[#342336] dark:text-[#FF9EC2]"
          >
            🎓 07:00
          </button>
        </div>
      </div>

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
              className="min-h-[44px] w-[118px] shrink-0 rounded-xl border border-[#F3B5CC] bg-white px-2.5 text-base font-bold text-[#2A3142] outline-none focus:border-[#EC4899] dark:border-[#4A354E] dark:bg-[#1A1D2B] dark:text-white"
            />
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="Misal: Berangkat kelas / Jemput temen..."
              className="min-h-[44px] flex-1 rounded-xl border border-[#F3B5CC] bg-white px-3.5 text-sm font-medium text-[#2A3142] placeholder-[#9B8592] outline-none focus:border-[#EC4899] dark:border-[#4A354E] dark:bg-[#1A1D2B] dark:text-white dark:placeholder-[#8E8195]"
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[11px] font-bold text-[#6E5D6A] dark:text-[#B5A9BA]">
                Hari:
              </span>
              <div className="flex gap-1.5 text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => setSelectedDays([])}
                  className="text-[#EC4899] hover:underline"
                >
                  Sekali
                </button>
                <span className="text-[#C7B6C0]">•</span>
                <button
                  type="button"
                  onClick={() => setSelectedDays([1, 2, 3, 4, 5])}
                  className="text-[#2563EB] hover:underline dark:text-[#7AB8F5]"
                >
                  Sen-Jum
                </button>
                <span className="text-[#C7B6C0]">•</span>
                <button
                  type="button"
                  onClick={() => setSelectedDays([0, 1, 2, 3, 4, 5, 6])}
                  className="text-[#2563EB] hover:underline dark:text-[#7AB8F5]"
                >
                  Tiap hari
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1">
              {DAY_LABELS.map((d) => {
                const active = selectedDays.includes(d.value);
                return (
                  <button
                    key={d.value}
                    type="button"
                    onClick={() => toggleDay(d.value)}
                    className={`min-h-[32px] rounded-xl text-[11px] font-bold transition ${
                      active
                        ? "bg-[#EC4899] text-white shadow-2xs"
                        : "bg-white text-[#635660] hover:bg-[#FDE4EC] dark:bg-[#1A1D2B] dark:text-[#B5A9BA]"
                    }`}
                  >
                    {d.short}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <span className="mb-1 block text-[11px] font-bold text-[#6E5D6A] dark:text-[#B5A9BA]">
                Ceklis barang:
              </span>
              <div className="flex flex-wrap gap-1">
                {SITUATIONS.map((sit) => (
                  <button
                    key={sit}
                    type="button"
                    onClick={() => setSituation(sit)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                      situation === sit
                        ? "bg-[#5CA4EA] text-white"
                        : "bg-white text-[#5C667E] hover:bg-[#E3F1FC] dark:bg-[#1A1D2B] dark:text-[#B5A9BA]"
                    }`}
                  >
                    {sit}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-1 block text-[11px] font-bold text-[#6E5D6A] dark:text-[#B5A9BA]">
                Ingatin awal:
              </span>
              <div className="flex flex-wrap gap-1">
                {PRE_ALERT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPreAlertMinutes(opt.value)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                      preAlertMinutes === opt.value
                        ? "bg-[#2A3142] text-white dark:bg-[#EC4899]"
                        : "bg-white text-[#5C667E] hover:bg-[#FDE4EC] dark:bg-[#1A1D2B] dark:text-[#B5A9BA]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#6E5D6A] dark:text-[#B5A9BA]">
                Nada lembut (klik buat dengerin):
              </span>
              {onGoToVoiceStudio && (
                <button
                  type="button"
                  onClick={onGoToVoiceStudio}
                  className="text-[11px] font-bold text-[#D9487B] hover:underline dark:text-[#FF9EC2]"
                >
                  + Rekam / Upload Suara Sendiri
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {RINGTONE_OPTIONS.map((rt) => {
                const active = !customSoundId && ringtone === rt.value;
                return (
                  <button
                    key={rt.value}
                    type="button"
                    data-sound="none"
                    onClick={() => {
                      setCustomSoundId("");
                      setRingtone(rt.value);
                      playAlarmMelody(rt.value);
                    }}
                    className={`min-h-[36px] rounded-xl border px-2 text-xs font-bold transition ${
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

            {customSounds.length > 0 && (
              <div className="mt-2">
                <span className="mb-1 block text-[11px] font-bold text-[#6E5D6A] dark:text-[#B5A9BA]">
                  Atau pakai suara rekaman / file kamu:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCustomSoundId("")}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                      !customSoundId
                        ? "bg-[#2A3142] text-white dark:bg-[#5CA4EA]"
                        : "bg-white text-[#5C667E] dark:bg-[#1A1D2B] dark:text-[#B5A9BA]"
                    }`}
                  >
                    Nada bawaan
                  </button>
                  {customSounds.map((snd) => (
                    <button
                      key={snd.id}
                      type="button"
                      data-sound="none"
                      onClick={() => {
                        setCustomSoundId(snd.id);
                        try {
                          const audio = new Audio(snd.dataUrl);
                          audio.play().catch(() => {});
                        } catch {}
                      }}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                        customSoundId === snd.id
                          ? "bg-[#EC4899] text-white"
                          : "bg-white text-[#B82E62] hover:bg-[#FDE4EC] dark:bg-[#1A1D2B] dark:text-[#FF9EC2]"
                      }`}
                    >
                      {snd.source === "recorded" ? "🎙️" : "🎵"} {snd.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan singkat / link (opsional)..."
            className="min-h-[38px] w-full rounded-xl border border-[#F3B5CC] bg-white px-3.5 text-xs font-medium text-[#2A3142] placeholder-[#9B8592] outline-none focus:border-[#EC4899] dark:border-[#4A354E] dark:bg-[#1A1D2B] dark:text-white"
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setStrictCheck((v) => !v)}
                aria-pressed={strictCheck}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  strictCheck
                    ? "bg-[#5CA4EA] text-white"
                    : "bg-white text-[#635660] dark:bg-[#1A1D2B] dark:text-[#B5A9BA]"
                }`}
              >
                Tahan matiin: {strictCheck ? "ON" : "OFF"}
              </button>

              <button
                type="button"
                onClick={() => setVoiceAlert((v) => !v)}
                aria-pressed={voiceAlert}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                  voiceAlert
                    ? "bg-[#EC4899] text-white"
                    : "bg-white text-[#635660] dark:bg-[#1A1D2B] dark:text-[#B5A9BA]"
                }`}
              >
                Bacain: {voiceAlert ? "ON" : "OFF"}
              </button>
            </div>

            <button
              type="submit"
              data-sound="save"
              className="min-h-[40px] rounded-2xl bg-gradient-to-r from-[#FF8FB7] to-[#EC4899] px-4 text-xs font-bold text-white shadow-xs transition hover:brightness-105"
            >
              + Pasang alarm
            </button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {normalizedReminders.map((item) => {
          const countdown =
            item.enabled && nowDate ? getCountdownInfo(item, nowDate) : null;
          const customObj = item.customSoundId
            ? customSounds.find((s) => s.id === item.customSoundId)
            : null;

          return (
            <div
              key={item.id}
              className={`rounded-2xl border p-4 transition ${
                item.enabled
                  ? "border-[#F8BBD0] bg-gradient-to-r from-[#FFF7FA] to-[#F5FAFF] dark:border-[#4D324D] dark:from-[#2C2133] dark:to-[#1F2A3E]"
                  : "border-[#ECE6EA] bg-[#FAF8F9] opacity-65 dark:border-[#2F3346] dark:bg-[#232638]"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-display text-xl font-bold text-[#D93875] dark:text-[#FF8FB7]">
                      {item.snoozeTargetTime || item.time}
                    </span>

                    {item.snoozeTargetTime && (
                      <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold text-[#92400E]">
                        💤 Jeda
                      </span>
                    )}

                    <span className="rounded-full bg-[#DCEEFF] px-2.5 py-0.5 text-[10px] font-bold text-[#245482] dark:bg-[#253650] dark:text-[#9CCBF4]">
                      {item.situation}
                    </span>

                    <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold text-[#6E5D6A] dark:bg-[#1A1D2B] dark:text-[#B5A9BA]">
                      {formatDaysSummary(item.days)}
                    </span>

                    {customObj && (
                      <span className="rounded-full bg-[#FDE4EC] px-2.5 py-0.5 text-[10px] font-bold text-[#B82E62] dark:bg-[#342336] dark:text-[#FF9EC2]">
                        🎙️ {customObj.name}
                      </span>
                    )}
                  </div>

                  <p className="mt-1 text-xs font-bold text-[#2A3142] dark:text-[#F4EFF6]">
                    {item.label}
                  </p>

                  {item.note && (
                    <p className="mt-0.5 line-clamp-1 text-[11px] font-medium text-[#6E5D6A] dark:text-[#B5A9BA]">
                      {item.note}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    data-sound="none"
                    onClick={() => onTestAlarm(item)}
                    title="Tes alarm ini"
                    className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/90 text-xs shadow-2xs transition hover:bg-[#FDE4EC] dark:bg-[#1A1D2B]"
                  >
                    🔔
                  </button>

                  <button
                    type="button"
                    data-sound="check"
                    onClick={() => toggleReminder(item.id)}
                    aria-pressed={item.enabled}
                    className={`min-h-[32px] rounded-full px-3 text-[11px] font-bold transition ${
                      item.enabled
                        ? "bg-[#EC4899] text-white"
                        : "bg-[#E5DCE1] text-[#5F545B] dark:bg-[#35394F] dark:text-[#B5A9BA]"
                    }`}
                  >
                    {item.enabled ? "ON" : "OFF"}
                  </button>

                  <button
                    type="button"
                    data-sound="delete"
                    onClick={() => deleteReminder(item.id)}
                    aria-label="Hapus alarm"
                    className="flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold text-[#8E7D87] transition hover:bg-[#FDE4EC] hover:text-[#BE185D] dark:hover:bg-[#3A2336]"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {countdown && (
                <div className="mt-3 border-t border-[#F3D5E2]/80 pt-2.5 dark:border-[#3A3044]">
                  <div className="mb-1 flex items-center justify-between text-[11px] font-bold">
                    <span className="text-[#C9366E] dark:text-[#FF9EC2]">
                      ⏳ {countdown.text}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/90 dark:bg-[#1A1D2B]">
                    <div
                      style={{ width: `${countdown.progressPct}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-[#FF8FB7] to-[#5CA4EA] transition-all duration-700"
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

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<TabId>("dashboard");
  const [nowDate, setNowDate] = useState<Date | null>(null);
  const [quickSearch, setQuickSearch] = useState("");

  const [theme, setTheme] = useLocalStorage<"light" | "dark">(
    "catet:theme:v1",
    "light"
  );
  const [soundEnabled, setSoundEnabled] = useLocalStorage<boolean>(
    "catet:sound-enabled:v1",
    true
  );

  const [customSounds, setCustomSounds] = useLocalStorage<CustomSound[]>(
    "catet:custom-alarm-sounds:v1",
    []
  );
  const [soundNameDraft, setSoundNameDraft] = useState("");
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [recordedPreviewUrl, setRecordedPreviewUrl] = useState<string | null>(
    null
  );
  const [recordedDataUrl, setRecordedDataUrl] = useState<string | null>(null);
  const [previewAudioId, setPreviewAudioId] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<BlobPart[]>([]);
  const previewPlayerRef = useRef<HTMLAudioElement | null>(null);
  const alarmAudioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [indoorSpots, setIndoorSpots] = useLocalStorage<IndoorSpot[]>(
    "catet:indoor-spots:v1",
    DEFAULT_INDOOR_SPOTS
  );
  const [singgahLogs, setSinggahLogs] = useLocalStorage<SinggahLog[]>(
    "catet:singgah-logs:v1",
    []
  );

  const [contextFocus, setContextFocus] = useLocalStorage<ContextFocus>(
    "catet:context-focus:v1",
    { text: "", updatedAt: null }
  );

  const [memories, setMemories] = useLocalStorage<MemoryItem[]>(
    "catet:memory-drop:v1",
    []
  );

  const [dailyTarget, setDailyTarget] = useLocalStorage<DailyTarget>(
    "catet:daily-target:v1",
    {
      dateKey: "1970-01-01",
      text: "",
      done: false,
      lowEnergy: false,
    }
  );

  const [checklists, setChecklists] = useLocalStorage<SituationChecklists>(
    "catet:quick-checklist:v1",
    DEFAULT_CHECKLISTS
  );

  const [vaultItems, setVaultItems] = useLocalStorage<VaultItem[]>(
    "catet:anti-sink-vault:v1",
    DEFAULT_VAULT
  );

  const [reminders, setReminders] = useLocalStorage<ReminderItem[]>(
    "catet:reminders:v1",
    DEFAULT_REMINDERS
  );

  const [toast, setToast] = useState<PopupItem | null>(null);
  const [celebration, setCelebration] = useState<PopupItem | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [ringingReminder, setRingingReminder] = useState<ReminderItem | null>(
    null
  );
  const [isMuted, setIsMuted] = useState(false);
  const [ringSeconds, setRingSeconds] = useState(0);
  const [copiedNote, setCopiedNote] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [strictHint, setStrictHint] = useState(false);
  const holdTimerRef = useRef<number | null>(null);

  useEffect(() => {
    globalButtonSoundEnabled = Boolean(soundEnabled);
  }, [soundEnabled]);

  useEffect(() => {
    const handleUnlock = () => unlockAudioContext();
    window.addEventListener("pointerdown", handleUnlock, { passive: true });
    window.addEventListener("keydown", handleUnlock, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", handleUnlock);
      window.removeEventListener("keydown", handleUnlock);
    };
  }, []);

  useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || typeof target.closest !== "function") return;
      const interactive = target.closest("button, [role='button']");
      if (!interactive) return;
      if (interactive instanceof HTMLButtonElement && interactive.disabled) {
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

  const triggerPopup = useCallback((payload: PopupPayload) => {
    const item: PopupItem = {
      ...payload,
      id: Date.now() + Math.random(),
    };

    if (payload.celebrate) {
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
    }, 2800);
  }, []);

  useEffect(() => {
    setNowDate(new Date());
    const timer = window.setInterval(() => {
      setNowDate(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const stopAlarmAudio = useCallback(() => {
    stopAlarmSpeech();
    if (alarmAudioRef.current) {
      try {
        alarmAudioRef.current.pause();
        alarmAudioRef.current.currentTime = 0;
      } catch {}
      alarmAudioRef.current = null;
    }
  }, []);

  const playCustomSoundById = useCallback(
    (soundId: string) => {
      const target = customSounds.find((s) => s.id === soundId);
      if (!target || !target.dataUrl) return false;
      stopAlarmAudio();
      try {
        const audio = new Audio(target.dataUrl);
        audio.loop = true;
        alarmAudioRef.current = audio;
        audio.play().catch(() => {});
        return true;
      } catch {
        return false;
      }
    },
    [customSounds, stopAlarmAudio]
  );

  const triggerRinging = useCallback(
    (reminder: Partial<ReminderItem>) => {
      const normalized = normalizeReminder(reminder);
      setRingingReminder(normalized);
      setIsMuted(false);
      setRingSeconds(0);
      setHoldProgress(0);
      setStrictHint(false);

      const usedCustom = normalized.customSoundId
        ? playCustomSoundById(normalized.customSoundId)
        : false;

      if (!usedCustom) {
        playAlarmMelody(normalized.ringtone);
      }
      triggerAlarmVibration();

      const unchecked = (checklists[normalized.situation] || []).filter(
        (c) => !c.checked
      );

      if (normalized.voiceAlert && !usedCustom) {
        const spokenClock = formatSpokenTime(normalized.time);
        const itemsSpeech =
          unchecked.length > 0
            ? `Jangan lupa cek ${unchecked
                .map((u) => u.label)
                .join(", sama ")} dulu ya sebelum jalan.`
            : `Barang buat ${normalized.situation} udah aman semua nih, gas berangkat!`;
        speakAlarmText(
          `Eh, udah ${spokenClock} nih, waktunya ${normalized.label}. ${itemsSpeech}`
        );
      }
    },
    [checklists, playCustomSoundById]
  );

  useEffect(() => {
    if (!nowDate) return;

    const nowTime = getCurrentHHMM(nowDate);
    const todayKey = getTodayKey(nowDate);
    const todayDow = nowDate.getDay();

    const currentList = reminders.map((r) => normalizeReminder(r));
    let didMutate = false;
    let nextList = [...currentList];

    const duePreAlert = nextList.find(
      (r) =>
        r.enabled &&
        r.preAlertMinutes > 0 &&
        isDayAllowed(r.days, todayDow) &&
        r.lastPreAlertDate !== todayKey &&
        subtractMinutesFromHHMM(r.time, r.preAlertMinutes) === nowTime
    );

    if (duePreAlert) {
      nextList = nextList.map((item) =>
        item.id === duePreAlert.id
          ? { ...item, lastPreAlertDate: todayKey }
          : item
      );
      didMutate = true;
      playPreAlertChime();

      const unchecked = (checklists[duePreAlert.situation] || []).filter(
        (c) => !c.checked
      );
      const hintMsg =
        unchecked.length > 0
          ? `Siap-siap! Masih ada ${unchecked.length} barang belum dicek.`
          : `Barang ${duePreAlert.situation} udah aman, siap jalan jam ${duePreAlert.time}.`;

      triggerPopup({
        title: `⏳ ${duePreAlert.preAlertMinutes} Menit Lagi: ${duePreAlert.label}`,
        message: hintMsg,
        tone: "blue",
      });
    }

    const dueMain = nextList.find((r) => {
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
      nextList = nextList.map((item) =>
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
      triggerRinging(dueMain);
    }

    if (didMutate) {
      setReminders(nextList);
    }
  }, [
    nowDate,
    reminders,
    checklists,
    triggerPopup,
    triggerRinging,
    setReminders,
  ]);

  useEffect(() => {
    if (!ringingReminder) return;

    const secTimer = window.setInterval(() => {
      setRingSeconds((s) => s + 1);
    }, 1000);

    const hasCustomAudio = Boolean(
      ringingReminder.customSoundId &&
        customSounds.some((s) => s.id === ringingReminder.customSoundId)
    );

    const repeatTimer = window.setInterval(() => {
      if (!isMuted) {
        if (!hasCustomAudio) {
          playAlarmMelody(ringingReminder.ringtone);
        }
        triggerAlarmVibration();
      }
    }, 3400);

    return () => {
      window.clearInterval(secTimer);
      window.clearInterval(repeatTimer);
    };
  }, [ringingReminder, isMuted, customSounds]);

  const stopAndCloseAlarm = useCallback(() => {
    stopAlarmAudio();
    if (holdTimerRef.current) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    setHoldProgress(0);
    setRingingReminder(null);
  }, [stopAlarmAudio]);

  const handleToggleChecklistItemInModal = (itemId: string) => {
    if (!ringingReminder) return;
    const situation = ringingReminder.situation;
    setChecklists((prev) => ({
      ...prev,
      [situation]: (prev[situation] || []).map((item) =>
        item.id === itemId ? { ...item, checked: !item.checked } : item
      ),
    }));
    setStrictHint(false);
  };

  const handleSnooze = (minutes: number) => {
    if (!ringingReminder) return;
    const nextTime = addMinutesToHHMM(new Date(), minutes);
    setReminders((prev) => {
      const normList = prev.map((r) => normalizeReminder(r));
      const exists = normList.some((r) => r.id === ringingReminder.id);
      if (exists) {
        return normList.map((r) =>
          r.id === ringingReminder.id
            ? { ...r, enabled: true, snoozeTargetTime: nextTime }
            : r
        );
      }
      return [
        normalizeReminder({
          ...ringingReminder,
          enabled: true,
          snoozeTargetTime: nextTime,
        }),
        ...normList,
      ];
    });

    stopAndCloseAlarm();
    triggerPopup({
      title: `💤 Dijeda ${minutes} menit`,
      message: `Alarm bunyi lagi jam ${nextTime}.`,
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
          title: "Alarm dimatiin",
          message: "Hati-hati di jalan ya.",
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

  const startVoiceRecording = async () => {
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      triggerPopup({
        title: "Mikrofon nggak tersedia",
        message:
          "Browser ini belum dukung rekam suara langsung, coba upload file audio.",
        tone: "pink",
      });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recordedChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) recordedChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: "audio/webm" });
        const objectUrl = URL.createObjectURL(blob);
        setRecordedPreviewUrl(objectUrl);

        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === "string") {
            setRecordedDataUrl(reader.result);
          }
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecordingVoice(true);
    } catch {
      triggerPopup({
        title: "Akses mikrofon ditolak",
        message: "Izinkan mikrofon dulu ya kalau mau rekam suara sendiri.",
        tone: "pink",
      });
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && isRecordingVoice) {
      mediaRecorderRef.current.stop();
      setIsRecordingVoice(false);
    }
  };

  const handleSaveRecordedSound = () => {
    if (!recordedDataUrl) return;
    const defaultTitle = `Suara Saya (${new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    })})`;
    const newSound: CustomSound = {
      id: createId(),
      name: soundNameDraft.trim() || defaultTitle,
      source: "recorded",
      dataUrl: recordedDataUrl,
    };
    setCustomSounds((prev) => [newSound, ...prev]);
    setSoundNameDraft("");
    setRecordedPreviewUrl(null);
    setRecordedDataUrl(null);
    triggerPopup({
      title: "Rekaman suara tersimpan",
      message: `"${newSound.name}" sekarang bisa dipilih pas bikin alarm.`,
      tone: "pink",
    });
  };

  const handleUploadAudioFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      triggerPopup({
        title: "File terlalu besar",
        message:
          "Pilih file audio di bawah 6 MB biar penyimpanan browser tetap ringan.",
        tone: "pink",
      });
      e.target.value = "";
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result !== "string") return;
      const cleanName = file.name.replace(/\.[^/.]+$/, "") || "Audio Upload";
      const newSound: CustomSound = {
        id: createId(),
        name: cleanName,
        source: "uploaded",
        dataUrl: reader.result,
      };
      setCustomSounds((prev) => [newSound, ...prev]);
      triggerPopup({
        title: "Audio berhasil diupload",
        message: `"${cleanName}" udah masuk daftar suara alarm.`,
        tone: "blue",
      });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleTogglePreviewSound = (sound: CustomSound) => {
    if (previewAudioId === sound.id) {
      if (previewPlayerRef.current) {
        previewPlayerRef.current.pause();
        previewPlayerRef.current = null;
      }
      setPreviewAudioId(null);
      return;
    }
    if (previewPlayerRef.current) {
      previewPlayerRef.current.pause();
      previewPlayerRef.current = null;
    }
    try {
      const audio = new Audio(sound.dataUrl);
      audio.onended = () => setPreviewAudioId(null);
      previewPlayerRef.current = audio;
      setPreviewAudioId(sound.id);
      audio.play().catch(() => setPreviewAudioId(null));
    } catch {
      setPreviewAudioId(null);
    }
  };

  const handleAddMemory = ({
    text,
    spot,
    spotEmoji,
  }: {
    text: string;
    spot: string;
    spotEmoji: string;
  }) => {
    setMemories((prev) => [
      {
        id: createId(),
        text,
        spot: spot || "Kamar",
        spotEmoji: spotEmoji || "🏠",
        done: false,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const handleToggleMemory = (id: string) => {
    setMemories((prev) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  };

  const handleDeleteMemory = (id: string) => {
    setMemories((prev) => prev.filter((item) => item.id !== id));
  };

  const handleToggleChecklistItem = (situation: SituationKey, id: string) => {
    setChecklists((prev) => ({
      ...prev,
      [situation]: (prev[situation] || []).map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      ),
    }));
  };

  const handleResetSituation = (situation: SituationKey) => {
    setChecklists((prev) => ({
      ...prev,
      [situation]: (prev[situation] || []).map((item) => ({
        ...item,
        checked: false,
      })),
    }));
  };

  const handleAddChecklistItem = (situation: SituationKey, label: string) => {
    setChecklists((prev) => ({
      ...prev,
      [situation]: [
        ...(prev[situation] || []),
        { id: createId(), label, checked: false },
      ],
    }));
  };

  const handleDeleteChecklistItem = (situation: SituationKey, id: string) => {
    setChecklists((prev) => ({
      ...prev,
      [situation]: (prev[situation] || []).filter((item) => item.id !== id),
    }));
  };

  const handleAddVaultItem = (payload: {
    title: string;
    content: string;
    tag: VaultTag;
  }) => {
    setVaultItems((prev) => [
      {
        id: createId(),
        title: payload.title,
        content: payload.content,
        tag: payload.tag,
        archived: false,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const handleToggleArchiveVault = (id: string) => {
    setVaultItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, archived: !item.archived } : item
      )
    );
  };

  const handleDeleteVaultItem = (id: string) => {
    setVaultItems((prev) => prev.filter((item) => item.id !== id));
  };

  const normalizedReminders = reminders.map((r) => normalizeReminder(r));
  const activeMemories = memories.filter((m) => !m.done);
  const activeVault = vaultItems.filter((v) => !v.archived);
  const activeReminders = normalizedReminders.filter((r) => r.enabled);
  const keluarRumahList = checklists["Keluar Rumah"] || [];
  const keluarSafeCount = keluarRumahList.filter((i) => i.checked).length;

  const todayLabel = nowDate
    ? nowDate.toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
      })
    : "Hari ini";

  const liveClock = nowDate
    ? nowDate.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "--:--:--";

  const filteredVaultPreview = quickSearch.trim()
    ? activeVault.filter(
        (v) =>
          v.title.toLowerCase().includes(quickSearch.toLowerCase()) ||
          v.content.toLowerCase().includes(quickSearch.toLowerCase())
      )
    : activeVault.slice(0, 2);

  const navItems: { id: TabId; emoji: string; label: string }[] = [
    { id: "dashboard", emoji: "🏠", label: "Beranda" },
    { id: "fokus", emoji: "🎯", label: "Fokus" },
    { id: "ingatan", emoji: "🧠", label: "Spot" },
    { id: "target", emoji: "🌿", label: "Target" },
    { id: "ceklis", emoji: "⏰", label: "Alarm" },
    { id: "brankas", emoji: "🔐", label: "Brankas" },
    { id: "pengaturan", emoji: "⚙️", label: "Atur" },
  ];

  const relatedModalItems = ringingReminder
    ? checklists[ringingReminder.situation] || []
    : [];
  const uncheckedModalItems = relatedModalItems.filter((item) => !item.checked);
  const needsHoldToDismiss =
    ringingReminder &&
    ringingReminder.strictCheck &&
    uncheckedModalItems.length > 0;
  const formattedRingDuration = `${String(
    Math.floor(ringSeconds / 60)
  ).padStart(2, "0")}:${String(ringSeconds % 60).padStart(2, "0")}`;
  const isNoteUrl = ringingReminder
    ? /^https?:\/\//i.test(ringingReminder.note.trim())
    : false;

  const handleTestAlarmFromHeader = () =>
    triggerRinging(
      activeReminders[0] || {
        id: "preview",
        label: "Waktunya Berangkat!",
        time: nowDate ? getCurrentHHMM(nowDate) : "07:15",
        situation: "Keluar Rumah",
      }
    );

  return (
    <div className={theme === "dark" ? "dark" : ""}>
      <div className="relative min-h-dvh overflow-x-hidden bg-gradient-to-br from-[#FDF4F7] via-[#FAF7FC] to-[#EEF6FD] text-[#2A3142] antialiased transition-colors duration-300 dark:from-[#131520] dark:via-[#181A28] dark:to-[#141C2B] dark:text-[#F4EFF6]">
        <div className="mx-auto flex min-h-dvh max-w-6xl">
          {/* Desktop Sidebar */}
          <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-[#F5D0DF] bg-[#FFFDF9]/90 p-5 dark:border-[#34293D] dark:bg-[#1B1E2E]/95 lg:flex">
            <div>
              <button
                type="button"
                onClick={() => setActiveTab("dashboard")}
                className="mb-7 flex items-center gap-3 px-1.5 text-left"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF8FB7] to-[#7AB8F5] text-xl shadow-xs">
                  🗒️
                </div>
                <div>
                  <span className="block font-display text-lg font-bold leading-none text-[#2A3142] dark:text-[#F7F2F9]">
                    catet gak sih<span className="text-[#EC4899]">?</span>
                  </span>
                  <span className="font-hand mt-0.5 block text-base font-bold text-[#8B7282] dark:text-[#B5A9BA]">
                    catatan santai anti-lupa
                  </span>
                </div>
              </button>

              <nav aria-label="Menu samping" className="space-y-1.5">
                {navItems.map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveTab(item.id)}
                      className={`flex min-h-[42px] w-full items-center gap-2.5 rounded-full px-4 py-2 text-left text-sm font-semibold transition ${
                        active
                          ? "bg-gradient-to-r from-[#FF92B9] via-[#F77FB0] to-[#F472B6] font-bold text-white shadow-[0_6px_16px_rgba(244,114,182,0.28)]"
                          : "text-[#584B54] hover:bg-[#FFF0F6] hover:text-[#2A3142] dark:text-[#C5B9CA] dark:hover:bg-[#29243A] dark:hover:text-white"
                      }`}
                    >
                      <span className="text-base leading-none">{item.emoji}</span>
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="rounded-3xl border border-[#B9DCF8] bg-gradient-to-br from-[#EEF7FF] to-[#FFF5F9] p-4 dark:border-[#2E4460] dark:from-[#212A3E] dark:to-[#2C2134]">
              <p className="font-display text-xs font-bold text-[#2A3142] dark:text-[#F7F2F9]">
                Tersimpan di browser
              </p>
              <p className="mt-1 text-[11px] leading-relaxed text-[#5C667E] dark:text-[#B5A9BA]">
                Semua catatan, spot rumah, rekaman suara, dan alarm kesimpen
                lokal.
              </p>
            </div>
          </aside>

          {/* Main Content Area */}
          <div className="min-w-0 flex-1">
            {activeTab === "dashboard" && (
              <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-6 lg:px-8 lg:pb-12 lg:pt-7">
                <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
                  <div className="order-1 lg:hidden">
                    <h1 className="font-display text-2xl font-bold tracking-tight text-[#2A3142] dark:text-[#F7F2F9]">
                      catet gak sih<span className="text-[#EC4899]">?</span>
                    </h1>
                    <p className="text-xs font-medium text-[#7A6271] dark:text-[#B5A9BA]">
                      {todayLabel}
                    </p>
                  </div>

                  <div className="relative order-3 w-full sm:order-2 sm:flex-1 lg:max-w-sm">
                    <input
                      type="search"
                      value={quickSearch}
                      onChange={(e) => setQuickSearch(e.target.value)}
                      placeholder="Cari catatan, resep, atau link..."
                      className="min-h-[42px] w-full rounded-full border border-[#F5D0DF] bg-[#FFFDF9] pl-9 pr-4 text-sm font-medium text-[#2A3142] placeholder-[#9B8592] outline-none transition focus:border-[#EC4899] dark:border-[#3D2B3E] dark:bg-[#1E2132] dark:text-[#F7F2F9] dark:placeholder-[#8E8195]"
                    />
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs">
                      🔍
                    </span>
                  </div>

                  <div className="order-2 flex items-center gap-2 sm:order-3">
                    <span className="hidden rounded-full border border-[#F5D0DF] bg-[#FFFDF9] px-3.5 py-2 text-xs font-semibold text-[#6E5665] dark:border-[#3D2B3E] dark:bg-[#1E2132] dark:text-[#C5B9CA] lg:inline-block">
                      {todayLabel}
                    </span>

                    {/* Desktop: Tes Alarm pill */}
                    <button
                      type="button"
                      data-sound="none"
                      onClick={handleTestAlarmFromHeader}
                      className="hidden h-10 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FF8FB7] to-[#F472B6] px-4 text-xs font-bold text-white shadow-xs transition hover:brightness-105 lg:flex"
                    >
                      <span>🔔</span>
                      <span>Tes Alarm ({activeReminders.length})</span>
                    </button>

                    {/* Mobile: Ikon Lonceng Tes Alarm + Gear Pengaturan */}
                    <div className="flex items-center gap-2 lg:hidden">
                      <button
                        type="button"
                        data-sound="none"
                        onClick={handleTestAlarmFromHeader}
                        aria-label={`Tes Alarm (${activeReminders.length} aktif)`}
                        className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#F5D0DF] bg-[#FFFDF9] text-[#EC4899] shadow-xs transition active:scale-95 dark:border-[#3D2B3E] dark:bg-[#1E2132] dark:text-[#FF8FB7]"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-5 w-5"
                        >
                          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8" />
                          <path d="M13.7 20a2 2 0 0 1-3.4 0" />
                        </svg>
                        {activeReminders.length > 0 && (
                          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#EC4899] px-1 text-[10px] font-bold text-white shadow-2xs">
                            {activeReminders.length}
                          </span>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setActiveTab("pengaturan")}
                        aria-label="Pengaturan"
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-[#F5D0DF] bg-[#FFFDF9] text-[#6E5665] shadow-xs transition active:scale-95 dark:border-[#3D2B3E] dark:bg-[#1E2132] dark:text-[#C5B9CA]"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-5 w-5"
                        >
                          <circle cx="12" cy="12" r="3" />
                          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
                        </svg>
                      </button>
                    </div>
                  </div>
                </header>

                <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_320px]">
                  <div className="space-y-6">
                    {/* Hero Fokus */}
                    <section className="animate-soft-enter rounded-3xl bg-gradient-to-r from-[#FF8BB5] via-[#F77EB0] to-[#8FBDF8] p-6 text-white shadow-[0_12px_28px_rgba(244,114,182,0.22)]">
                      <span className="font-hand text-lg font-bold text-white/95">
                        pelan-pelan, satu hal aja dulu
                      </span>

                      <h2 className="mt-1 font-display text-2xl font-bold leading-snug">
                        {contextFocus.text
                          ? contextFocus.text
                          : "Belum nulis lagi ngerjain apa sekarang."}
                      </h2>
                      <p className="mt-1.5 text-xs font-medium text-white/90">
                        Pasang 1 fokus biar nggak gampang ke-distract pas pindah
                        tab.
                      </p>

                      <div className="mt-4 flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          onClick={() => setActiveTab("fokus")}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-white px-4 text-xs font-bold text-[#C9366E] shadow-2xs transition hover:bg-[#FFF5F9]"
                        >
                          <span>🎯</span>
                          <span>
                            {contextFocus.text ? "Ganti fokus" : "Pasang fokus"}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTab("ceklis")}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/60 bg-white/20 px-4 text-xs font-bold text-white transition hover:bg-white/30"
                        >
                          <span>⏰</span>
                          <span>Atur alarm</span>
                        </button>
                      </div>
                    </section>

                    {/* Dua Kartu Utama: Spot Barang & Target Santai */}
                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                      <div className="animate-soft-enter flex flex-col justify-between rounded-3xl border border-[#F5D0DF] bg-[#FFFDF9] p-5 shadow-[0_8px_24px_rgba(244,114,182,0.08)] dark:border-[#3D2B3E] dark:bg-[#1E2132]">
                        <div>
                          <div className="mb-2 flex items-center justify-between">
                            <span className="rounded-full bg-[#FDE4EC] px-3 py-0.5 text-[11px] font-bold text-[#B82E62] dark:bg-[#342336] dark:text-[#FF9EC2]">
                              {activeMemories.length} titipan
                            </span>
                            <button
                              type="button"
                              onClick={() => setActiveTab("ingatan")}
                              className="text-xs font-bold text-[#EC4899] hover:underline"
                            >
                              Buka →
                            </button>
                          </div>

                          <h3 className="font-display text-lg font-bold text-[#2A3142] dark:text-[#F7F2F9]">
                            🏠 Spot Barang & Singgah
                          </h3>

                          {activeMemories.length > 0 ? (
                            <ul className="mt-3 space-y-2">
                              {activeMemories.slice(0, 2).map((item) => (
                                <li
                                  key={item.id}
                                  className="flex items-center justify-between gap-2 rounded-2xl bg-[#FFF7FA] px-3 py-2 text-xs font-semibold text-[#2A3142] dark:bg-[#272A3E] dark:text-[#F4EFF6]"
                                >
                                  <span className="truncate">{item.text}</span>
                                  {item.spot && (
                                    <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-[#B82E62] dark:bg-[#1A1D2B] dark:text-[#FF9EC2]">
                                      {item.spotEmoji || "🏠"} {item.spot}
                                    </span>
                                  )}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="mt-2.5 text-xs leading-relaxed text-[#6E5D6A] dark:text-[#B5A9BA]">
                              Catat barang yang baru ditaruh di kamar atau meja,
                              plus jejak singgah di luar.
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => setActiveTab("ingatan")}
                          className="mt-4 flex min-h-[38px] w-full items-center justify-center rounded-full bg-gradient-to-r from-[#FF8FB7] to-[#F472B6] px-4 text-xs font-bold text-white shadow-2xs transition hover:brightness-105"
                        >
                          + Catat spot barang
                        </button>
                      </div>

                      <div className="animate-soft-enter flex flex-col justify-between rounded-3xl border border-[#B9DCF8] bg-gradient-to-br from-[#EFF7FF] to-[#FFFDF9] p-5 shadow-[0_8px_24px_rgba(92,164,234,0.09)] dark:border-[#2B3D56] dark:from-[#1D273B] dark:to-[#1E2132]">
                        <div>
                          <div className="mb-2 flex items-center justify-between">
                            <span className="rounded-full bg-[#5CA4EA] px-3 py-0.5 text-[11px] font-bold text-white">
                              {dailyTarget.lowEnergy
                                ? "🪫 Lowbat"
                                : "1 Target"}
                            </span>
                            <button
                              type="button"
                              onClick={() => setActiveTab("target")}
                              className="text-xs font-bold text-[#2563EB] hover:underline dark:text-[#7AB8F5]"
                            >
                              Atur →
                            </button>
                          </div>

                          <h3 className="font-display text-lg font-bold text-[#2A3142] dark:text-[#F7F2F9]">
                            🌿 Target Santai
                          </h3>

                          <div className="mt-3 rounded-2xl border border-[#C9E3FA] bg-white p-3 dark:border-[#2E4460] dark:bg-[#191C2B]">
                            {dailyTarget.text ? (
                              <p
                                className={`text-sm font-bold ${
                                  dailyTarget.done
                                    ? "text-[#7A8499] line-through"
                                    : "text-[#2A3142] dark:text-[#F7F2F9]"
                                }`}
                              >
                                {dailyTarget.done ? "✓ " : ""}
                                {dailyTarget.text}
                              </p>
                            ) : (
                              <p className="text-xs font-medium text-[#5C667E] dark:text-[#B5A9BA]">
                                Satu hal ringan aja hari ini biar nggak
                                overthinking.
                              </p>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => setActiveTab("target")}
                          className="mt-4 flex min-h-[38px] w-full items-center justify-center rounded-full bg-[#5CA4EA] px-4 text-xs font-bold text-white shadow-2xs transition hover:bg-[#4692DF]"
                        >
                          {dailyTarget.text ? "Edit target" : "Pasang 1 target"}
                        </button>
                      </div>
                    </div>

                    {/* Brankas Ringkas */}
                    <section className="rounded-3xl border border-[#F5D0DF] bg-[#FFFDF9] p-5 shadow-[0_8px_24px_rgba(244,114,182,0.07)] dark:border-[#3D2B3E] dark:bg-[#1E2132]">
                      <div className="mb-3 flex items-center justify-between">
                        <div>
                          <h3 className="font-display text-base font-bold text-[#2A3142] dark:text-[#F7F2F9]">
                            🔐 Brankas Catatan ({activeVault.length})
                          </h3>
                          <p className="text-xs text-[#6E5D6A] dark:text-[#B5A9BA]">
                            Potongan chat, resep, dan link yang sering dicari
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab("brankas")}
                          className="rounded-full bg-[#FDE4EC] px-3.5 py-1.5 text-xs font-bold text-[#B82E62] transition hover:bg-[#F9C8D9] dark:bg-[#342336] dark:text-[#FF9EC2]"
                        >
                          Buka brankas →
                        </button>
                      </div>

                      {filteredVaultPreview.length > 0 ? (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {filteredVaultPreview.map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setActiveTab("brankas")}
                              className="flex flex-col items-start rounded-2xl border border-[#F5DCE6] bg-[#FFF9FB] p-3.5 text-left transition hover:border-[#5CA4EA] dark:border-[#3D2B3E] dark:bg-[#25283C]"
                            >
                              <span className="inline-block rounded-full bg-[#DCEEFF] px-2.5 py-0.5 text-[10px] font-bold text-[#245482] dark:bg-[#253650] dark:text-[#9CCBF4]">
                                {item.tag}
                              </span>
                              <h4 className="mt-2 line-clamp-1 text-xs font-bold text-[#2A3142] dark:text-[#F7F2F9]">
                                {item.title}
                              </h4>
                              <p className="mt-1 line-clamp-2 text-[11px] text-[#635660] dark:text-[#B5A9BA]">
                                {item.content}
                              </p>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <p className="rounded-2xl border border-dashed border-[#F3C6D7] bg-[#FFF9FB] p-4 text-center text-xs font-medium text-[#7A6271] dark:border-[#3D2B3E] dark:bg-[#25283C] dark:text-[#B5A9BA]">
                          Belum ada catatan yang cocok.
                        </p>
                      )}
                    </section>
                  </div>

                  {/* Kolom Kanan: Alarm & Ceklis Barang */}
                  <aside className="space-y-6">
                    <section className="rounded-3xl border border-[#F5D0DF] bg-[#FFFDF9] p-5 shadow-[0_8px_24px_rgba(244,114,182,0.09)] dark:border-[#3D2B3E] dark:bg-[#1E2132]">
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <h3 className="font-display text-base font-bold text-[#2A3142] dark:text-[#F7F2F9]">
                            ⏰ Alarm
                          </h3>
                          <span className="rounded-full bg-[#FDE4EC] px-2 py-0.5 font-mono text-[10px] font-bold text-[#B82E62] dark:bg-[#342336] dark:text-[#FF9EC2]">
                            {liveClock}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab("ceklis")}
                          className="text-xs font-bold text-[#EC4899] hover:underline"
                        >
                          + Atur
                        </button>
                      </div>

                      <div className="space-y-2.5">
                        {normalizedReminders.slice(0, 3).map((rem) => {
                          const cd =
                            rem.enabled && nowDate
                              ? getShortCountdown(rem, nowDate)
                              : null;
                          return (
                            <div
                              key={rem.id}
                              className={`rounded-2xl p-3.5 transition ${
                                rem.enabled
                                  ? "bg-gradient-to-r from-[#FF8FB7] to-[#F472B6] text-white shadow-2xs"
                                  : "border border-[#F0E4EA] bg-[#FAF6F8] text-[#5C5058] dark:border-[#2F3346] dark:bg-[#25283C] dark:text-[#B5A9BA]"
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0 pr-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="font-display text-base font-bold">
                                      {rem.snoozeTargetTime || rem.time}
                                    </span>
                                    {cd && (
                                      <span className="rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-bold">
                                        ⏳ {cd}
                                      </span>
                                    )}
                                  </div>
                                  <p className="truncate text-xs font-semibold opacity-95">
                                    {rem.label}
                                  </p>
                                </div>

                                <button
                                  type="button"
                                  data-sound="none"
                                  onClick={() => triggerRinging(rem)}
                                  className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                                    rem.enabled
                                      ? "bg-white text-[#C9366E]"
                                      : "bg-[#E2D6DC] text-[#4D4249] dark:bg-[#35394F] dark:text-[#B5A9BA]"
                                  }`}
                                >
                                  Tes
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>

                    <section className="rounded-3xl border border-[#B9DCF8] bg-[#FFFDF9] p-5 shadow-[0_8px_24px_rgba(92,164,234,0.09)] dark:border-[#2B3D56] dark:bg-[#1E2132]">
                      <div className="mb-3 flex items-center justify-between">
                        <div>
                          <h3 className="font-display text-base font-bold text-[#2A3142] dark:text-[#F7F2F9]">
                            🎒 Cek Barang
                          </h3>
                          <p className="text-[11px] font-semibold text-[#5C667E] dark:text-[#B5A9BA]">
                            Keluar Rumah: {keluarSafeCount}/
                            {keluarRumahList.length} aman
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab("ceklis")}
                          className="rounded-full bg-[#DCEEFF] px-2.5 py-1 text-[11px] font-bold text-[#245482] dark:bg-[#253650] dark:text-[#9CCBF4]"
                        >
                          Semua
                        </button>
                      </div>

                      <div className="space-y-2">
                        {keluarRumahList.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            data-sound="check"
                            onClick={() =>
                              handleToggleChecklistItem("Keluar Rumah", item.id)
                            }
                            className={`flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition ${
                              item.checked
                                ? "border-[#9CCBF4] bg-[#EDF6FF] text-[#22517D] dark:border-[#2E4460] dark:bg-[#223047] dark:text-[#BAE0FF]"
                                : "border-[#FAD2E1] bg-[#FFF8FB] text-[#2A3142] hover:border-[#EC4899] dark:border-[#3D2B3E] dark:bg-[#26293D] dark:text-[#F4EFF6]"
                            }`}
                          >
                            <span
                              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-[11px] font-bold ${
                                item.checked
                                  ? "border-[#5CA4EA] bg-[#5CA4EA] text-white"
                                  : "border-[#F29EC0] bg-white dark:bg-[#1A1D2B]"
                              }`}
                            >
                              {item.checked ? "✓" : ""}
                            </span>
                            <span className="truncate text-xs font-bold">
                              {item.label}
                            </span>
                          </button>
                        ))}
                      </div>
                    </section>
                  </aside>
                </div>
              </main>
            )}

            {activeTab === "fokus" && (
              <main className="mx-auto w-full max-w-2xl px-4 pb-28 pt-6 lg:px-8 lg:pb-12 lg:pt-7">
                <PageHeader
                  title="🎯 Fokus Sekarang"
                  subtitle="Tulis 1 aktivitas utama biar nggak gampang ke-distract"
                  onBack={() => setActiveTab("dashboard")}
                />
                <ContextAnchor
                  value={contextFocus}
                  onChange={setContextFocus}
                  triggerPopup={triggerPopup}
                />
              </main>
            )}

            {activeTab === "ingatan" && (
              <main className="mx-auto w-full max-w-2xl px-4 pb-28 pt-6 lg:px-8 lg:pb-12 lg:pt-7">
                <PageHeader
                  title="🧠 Spot Barang & Jejak Singgah"
                  subtitle="Atur ruangan di rumah & catat tempat singgah atau parkir di luar"
                  onBack={() => setActiveTab("dashboard")}
                />
                <MemoryDrop
                  items={memories}
                  indoorSpots={indoorSpots}
                  onAddIndoorSpot={(spot) =>
                    setIndoorSpots((prev) => [...prev, spot])
                  }
                  onRemoveIndoorSpot={(id) =>
                    setIndoorSpots((prev) => prev.filter((s) => s.id !== id))
                  }
                  onAdd={handleAddMemory}
                  onToggle={handleToggleMemory}
                  onDelete={handleDeleteMemory}
                  singgahLogs={singgahLogs}
                  onAddSinggahLog={(entry) =>
                    setSinggahLogs((prev) => [entry, ...prev])
                  }
                  onDeleteSinggahLog={(id) =>
                    setSinggahLogs((prev) => prev.filter((l) => l.id !== id))
                  }
                  triggerPopup={triggerPopup}
                />
              </main>
            )}

            {activeTab === "target" && (
              <main className="mx-auto w-full max-w-2xl px-4 pb-28 pt-6 lg:px-8 lg:pb-12 lg:pt-7">
                <PageHeader
                  title="🌿 Target Santai"
                  subtitle="Cukup 1 target ringan biar hari ini jalan tanpa ribet"
                  onBack={() => setActiveTab("dashboard")}
                />
                <DailyChillTarget
                  value={dailyTarget}
                  onChange={setDailyTarget}
                  triggerPopup={triggerPopup}
                />
              </main>
            )}

            {activeTab === "ceklis" && (
              <main className="mx-auto w-full max-w-2xl px-4 pb-28 pt-6 lg:px-8 lg:pb-12 lg:pt-7">
                <PageHeader
                  title="⏰ Smart Alarm & Cek Barang"
                  subtitle="Atur pengingat cerdas & pastikan barang penting nggak ketinggalan"
                  onBack={() => setActiveTab("dashboard")}
                />
                <div className="space-y-6">
                  <ReminderPanel
                    reminders={normalizedReminders}
                    setReminders={setReminders}
                    customSounds={customSounds}
                    nowDate={nowDate}
                    onTestAlarm={triggerRinging}
                    onGoToVoiceStudio={() => setActiveTab("pengaturan")}
                    triggerPopup={triggerPopup}
                  />
                  <QuickExitChecklist
                    data={checklists}
                    onToggleItem={handleToggleChecklistItem}
                    onResetSituation={handleResetSituation}
                    onAddItem={handleAddChecklistItem}
                    onDeleteItem={handleDeleteChecklistItem}
                    triggerPopup={triggerPopup}
                  />
                </div>
              </main>
            )}

            {activeTab === "brankas" && (
              <main className="mx-auto w-full max-w-2xl px-4 pb-28 pt-6 lg:px-8 lg:pb-12 lg:pt-7">
                <PageHeader
                  title="🔐 Brankas Catatan"
                  subtitle="Simpan chat penting, resep, modul & link biar nggak kelelep"
                  onBack={() => setActiveTab("dashboard")}
                />
                <AntiSinkVault
                  items={vaultItems}
                  onAdd={handleAddVaultItem}
                  onToggleArchive={handleToggleArchiveVault}
                  onDelete={handleDeleteVaultItem}
                  triggerPopup={triggerPopup}
                />
              </main>
            )}

            {activeTab === "pengaturan" && (
              <main className="mx-auto w-full max-w-2xl px-4 pb-28 pt-6 lg:px-8 lg:pb-12 lg:pt-7">
                <PageHeader
                  title="⚙️ Pengaturan"
                  subtitle="Tema, suara tombol, rekam/upload suara alarm, dan uji coba"
                  onBack={() => setActiveTab("dashboard")}
                />

                <div className="space-y-5">
                  <section className="animate-soft-enter rounded-3xl border border-[#F5D0DF] bg-[#FFFDF9] p-5 shadow-[0_8px_24px_rgba(244,114,182,0.08)] dark:border-[#3D2B3E] dark:bg-[#1E2132]">
                    <div className="mb-3">
                      <h2 className="font-display text-base font-bold text-[#2A3142] dark:text-[#F7F2F9]">
                        🎨 Tema Tampilan
                      </h2>
                      <p className="text-xs text-[#6E5D6A] dark:text-[#B5A9BA]">
                        Pilih nuansa terang atau mode gelap
                      </p>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setTheme("light");
                          triggerPopup({
                            title: "Mode terang aktif",
                            tone: "pink",
                          });
                        }}
                        className={`flex flex-col items-start rounded-2xl border-2 p-3.5 text-left transition ${
                          theme === "light"
                            ? "border-[#EC4899] bg-gradient-to-br from-[#FFF0F6] to-[#EEF7FF]"
                            : "border-[#E9DCE3] bg-[#FAF6F8] opacity-75 hover:opacity-100 dark:border-[#33374E] dark:bg-[#262A3E]"
                        }`}
                      >
                        <span className="mb-1.5 text-xl leading-none">🌸</span>
                        <span className="font-display text-sm font-bold text-[#2A3142] dark:text-[#F7F2F9]">
                          Mode Terang
                        </span>
                        <span className="text-[11px] font-medium text-[#6E5D6A] dark:text-[#B5A9BA]">
                          Krem & Pastel
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setTheme("dark");
                          triggerPopup({
                            title: "Mode gelap aktif",
                            tone: "blue",
                          });
                        }}
                        className={`flex flex-col items-start rounded-2xl border-2 p-3.5 text-left transition ${
                          theme === "dark"
                            ? "border-[#7AB8F5] bg-[#161927] text-white"
                            : "border-[#E9DCE3] bg-[#FAF6F8] opacity-75 hover:opacity-100 dark:border-[#33374E] dark:bg-[#262A3E]"
                        }`}
                      >
                        <span className="mb-1.5 text-xl leading-none">🌙</span>
                        <span
                          className={`font-display text-sm font-bold ${
                            theme === "dark"
                              ? "text-white"
                              : "text-[#2A3142] dark:text-[#F7F2F9]"
                          }`}
                        >
                          Mode Gelap
                        </span>
                        <span
                          className={`text-[11px] font-medium ${
                            theme === "dark"
                              ? "text-[#C5BCD0]"
                              : "text-[#6E5D6A] dark:text-[#B5A9BA]"
                          }`}
                        >
                          Adem Pas Malem
                        </span>
                      </button>
                    </div>
                  </section>

                  <section className="animate-soft-enter rounded-3xl border border-[#B9DCF8] bg-[#FFFDF9] p-5 shadow-[0_8px_24px_rgba(92,164,234,0.08)] dark:border-[#2B3D56] dark:bg-[#1E2132]">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h2 className="font-display text-base font-bold text-[#2A3142] dark:text-[#F7F2F9]">
                          🔊 Efek Suara Tombol
                        </h2>
                        <p className="mt-0.5 text-xs text-[#6E5D6A] dark:text-[#B5A9BA]">
                          Bunyi lembut tiap klik tombol atau centang
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const next = !soundEnabled;
                          setSoundEnabled(next);
                          triggerPopup({
                            title: next ? "Suara tombol: ON" : "Suara tombol: OFF",
                            tone: next ? "pink" : "blue",
                          });
                        }}
                        aria-pressed={soundEnabled}
                        className={`min-h-[40px] shrink-0 rounded-full px-5 text-xs font-bold text-white transition ${
                          soundEnabled
                            ? "bg-gradient-to-r from-[#FF8FB7] to-[#EC4899]"
                            : "bg-[#94A3B8] dark:bg-[#475569]"
                        }`}
                      >
                        {soundEnabled ? "🔊 ON" : "🔇 OFF"}
                      </button>
                    </div>
                  </section>

                  <section className="animate-soft-enter rounded-3xl border border-[#F5D0DF] bg-[#FFFDF9] p-5 shadow-[0_8px_24px_rgba(244,114,182,0.08)] dark:border-[#3D2B3E] dark:bg-[#1E2132]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="font-display text-base font-bold text-[#2A3142] dark:text-[#F7F2F9]">
                          🎙️ Rekam atau Upload Suara Alarm Sendiri
                        </h2>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#6E5D6A] dark:text-[#B5A9BA]">
                          Rekam suara kamu langsung dari mic atau upload file
                          audio (.mp3, .wav, .ogg, .m4a) buat diputar pas alarm
                          bunyi.
                        </p>
                      </div>
                      <span className="font-hand text-base font-bold text-[#D9487B] dark:text-[#FF9EC2]">
                        suara bebas pilih
                      </span>
                    </div>

                    <div className="mt-4 space-y-3 rounded-2xl border border-[#F5DCE6] bg-[#FFF8FB] p-4 dark:border-[#3D2B3E] dark:bg-[#25283C]">
                      <div className="flex flex-wrap items-center gap-2">
                        {!isRecordingVoice ? (
                          <button
                            type="button"
                            data-sound="none"
                            onClick={startVoiceRecording}
                            className="min-h-[40px] rounded-2xl bg-[#EC4899] px-4 text-xs font-bold text-white transition hover:bg-[#DB2777]"
                          >
                            🎙️ Rekam dari Mic
                          </button>
                        ) : (
                          <button
                            type="button"
                            data-sound="none"
                            onClick={stopVoiceRecording}
                            className="min-h-[40px] animate-pulse rounded-2xl bg-[#EF4444] px-4 text-xs font-bold text-white"
                          >
                            ⏹️ Stop Rekaman
                          </button>
                        )}

                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.webm"
                          onChange={handleUploadAudioFile}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="min-h-[40px] rounded-2xl border border-[#B9DCF8] bg-[#EEF7FF] px-4 text-xs font-bold text-[#235280] transition hover:bg-[#DCEEFF] dark:border-[#2E4460] dark:bg-[#223047] dark:text-[#BAE0FF]"
                        >
                          📁 Upload File Audio
                        </button>
                      </div>

                      {recordedPreviewUrl && (
                        <div className="space-y-2.5 rounded-2xl border border-[#F3C6D7] bg-white p-3 dark:border-[#4A354E] dark:bg-[#1A1D2B]">
                          <p className="text-xs font-bold text-[#2A3142] dark:text-[#F7F2F9]">
                            Dengerin dulu hasil rekamanmu:
                          </p>
                          <audio
                            controls
                            src={recordedPreviewUrl}
                            className="h-9 w-full"
                          />
                          <div className="flex gap-2">
                            <input
                              type="text"
                              value={soundNameDraft}
                              onChange={(e) => setSoundNameDraft(e.target.value)}
                              placeholder="Beri nama suara (misal: Pesan pagi, Pengingat kunci...)"
                              className="min-h-[38px] flex-1 rounded-xl border border-[#F0C8D8] bg-[#FFFDF9] px-3 text-xs font-medium text-[#2A3142] outline-none dark:border-[#4A354E] dark:bg-[#25283C] dark:text-white"
                            />
                            <button
                              type="button"
                              data-sound="save"
                              onClick={handleSaveRecordedSound}
                              className="min-h-[38px] rounded-xl bg-[#EC4899] px-3.5 text-xs font-bold text-white transition hover:bg-[#DB2777]"
                            >
                              Simpan Suara
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {customSounds.length > 0 && (
                      <div className="mt-4 space-y-2">
                        <p className="text-xs font-bold text-[#4A3B46] dark:text-[#E2D8E6]">
                          Suara tersimpan ({customSounds.length}):
                        </p>
                        {customSounds.map((snd) => {
                          const playing = previewAudioId === snd.id;
                          return (
                            <div
                              key={snd.id}
                              className="flex items-center justify-between gap-2 rounded-2xl border border-[#EFE2E8] bg-[#FFFDF9] px-3.5 py-2.5 dark:border-[#343850] dark:bg-[#25283C]"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-bold text-[#2A3142] dark:text-[#F7F2F9]">
                                  {snd.source === "recorded" ? "🎙️" : "🎵"}{" "}
                                  {snd.name}
                                </p>
                                <span className="text-[10px] font-medium text-[#7A6271] dark:text-[#B5A9BA]">
                                  {snd.source === "recorded"
                                    ? "Hasil rekaman mic"
                                    : "File audio upload"}
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  data-sound="none"
                                  onClick={() => handleTogglePreviewSound(snd)}
                                  className="rounded-xl bg-[#EEF7FF] px-3 py-1.5 text-xs font-bold text-[#235280] hover:bg-[#DCEEFF] dark:bg-[#223047] dark:text-[#BAE0FF]"
                                >
                                  {playing ? "⏹️ Stop" : "▶️ Putar"}
                                </button>
                                <button
                                  type="button"
                                  data-sound="delete"
                                  onClick={() => {
                                    if (
                                      previewAudioId === snd.id &&
                                      previewPlayerRef.current
                                    ) {
                                      previewPlayerRef.current.pause();
                                      setPreviewAudioId(null);
                                    }
                                    setCustomSounds((prev) =>
                                      prev.filter((item) => item.id !== snd.id)
                                    );
                                  }}
                                  className="rounded-xl px-2.5 py-1.5 text-xs font-bold text-[#BE185D] hover:bg-[#FDE4EC]"
                                >
                                  Hapus
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        data-sound="none"
                        onClick={() =>
                          triggerRinging({
                            id: "test-settings",
                            label: "Berangkat Kuliah Pagi",
                            time: nowDate ? getCurrentHHMM(nowDate) : "07:15",
                            situation: "Berangkat",
                            ringtone: "pastel",
                            customSoundId: customSounds[0]?.id || null,
                            note: "Pastikan laptop, charger & KTM udah masuk tas!",
                            strictCheck: true,
                            voiceAlert: true,
                          })
                        }
                        className="min-h-[40px] rounded-2xl bg-gradient-to-r from-[#FF8FB7] to-[#7AB8F5] px-4 text-xs font-bold text-white shadow-xs transition hover:brightness-105"
                      >
                        🔔 Tes Smart Alarm
                      </button>
                    </div>
                  </section>
                </div>
              </main>
            )}
          </div>
        </div>

        {/* Mobile Bottom Navigation (4 tab rapi dengan ikon garis) */}
        <nav
          aria-label="Navigasi utama"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-[#F5DDE6]/90 bg-[#FFFDF9]/90 px-3 pt-2 pb-[max(0.625rem,env(safe-area-inset-bottom))] backdrop-blur-md dark:border-[#302A3D] dark:bg-[#1B1E2E]/90 lg:hidden"
        >
          <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
            {MOBILE_NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => setActiveTab(item.id)}
                  className="flex flex-col items-center justify-center gap-1 rounded-2xl py-1 transition active:scale-95"
                >
                  <span
                    className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${
                      isActive
                        ? "bg-[#FCE7F3]/90 dark:bg-[#EC4899]/20"
                        : "bg-transparent"
                    }`}
                  >
                    <MobileNavIcon id={item.id} active={isActive} />
                  </span>
                  <span
                    className={`text-[11px] leading-none transition-colors ${
                      isActive
                        ? "font-bold text-[#DB2777] dark:text-[#FF9EC2]"
                        : "font-medium text-[#8A7D88] dark:text-[#8E869A]"
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* Smart Alarm Modal */}
        {ringingReminder && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Alarm pengingat"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#181B29]/75 p-4 backdrop-blur-md"
          >
            <div className="animate-modal-spring relative w-full max-w-md overflow-hidden rounded-[32px] border-2 border-[#FF9EC2] bg-[#FFFDF9] shadow-[0_24px_60px_rgba(236,72,153,0.34)] dark:border-[#5B3956] dark:bg-[#1B1E2E]">
              <div className="relative overflow-hidden bg-gradient-to-r from-[#FF7EB3] via-[#F472B6] to-[#68AEF6] px-5 pb-5 pt-4 text-white">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/25 px-3 py-1 text-xs font-bold">
                    <span>⏰</span>
                    <span>Waktunya {ringingReminder.situation}</span>
                  </span>

                  <span className="rounded-full bg-black/20 px-2.5 py-0.5 font-mono text-xs font-bold">
                    🔔 {formattedRingDuration}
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
                        Buka Link ↗
                      </a>
                    ) : (
                      <button
                        type="button"
                        data-sound="check"
                        onClick={() => {
                          copyTextSafe(ringingReminder.note);
                          setCopiedNote(true);
                          window.setTimeout(() => setCopiedNote(false), 1500);
                        }}
                        className="shrink-0 rounded-xl bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[#C9366E]"
                      >
                        {copiedNote ? "✅ Disalin" : "Salin"}
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="p-5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-display text-xs font-bold text-[#2A3142] dark:text-[#F7F2F9]">
                    🎒 Cek Barang ({ringingReminder.situation})
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      uncheckedModalItems.length === 0
                        ? "bg-[#DCEEFF] text-[#245482] dark:bg-[#243652] dark:text-[#9CCBF4]"
                        : "bg-[#FDE4EC] text-[#B82E62] dark:bg-[#38233A] dark:text-[#FF9EC2]"
                    }`}
                  >
                    {uncheckedModalItems.length === 0
                      ? "✅ Semua aman"
                      : `${uncheckedModalItems.length} belum dicek`}
                  </span>
                </div>

                {relatedModalItems.length > 0 ? (
                  <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                    {relatedModalItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        data-sound="check"
                        onClick={() =>
                          handleToggleChecklistItemInModal(item.id)
                        }
                        className={`flex w-full items-center gap-2.5 rounded-2xl border px-3 py-2 text-left text-xs font-bold transition ${
                          item.checked
                            ? "border-[#9CCBF4] bg-[#EDF6FF] text-[#22517D] dark:border-[#2E4460] dark:bg-[#223047] dark:text-[#BAE0FF]"
                            : "border-[#FAD2E1] bg-[#FFF8FB] text-[#2A3142] hover:border-[#EC4899] dark:border-[#3D2B3E] dark:bg-[#25283C] dark:text-[#F4EFF6]"
                        }`}
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-[11px] ${
                            item.checked
                              ? "border-[#5CA4EA] bg-[#5CA4EA] text-white"
                              : "border-[#F29EC0] bg-white dark:bg-[#1A1D2B]"
                          }`}
                        >
                          {item.checked ? "✓" : ""}
                        </span>
                        <span
                          className={
                            item.checked ? "line-through opacity-75" : ""
                          }
                        >
                          {item.label}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-[#B9DCF8] bg-[#EEF7FF] p-3 text-xs font-medium text-[#235280] dark:border-[#2E4460] dark:bg-[#1E2A3D] dark:text-[#BAE0FF]">
                    ✅ Daftar barang kosong, langsung siap berangkat.
                  </div>
                )}

                <div className="mt-4 grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => handleSnooze(5)}
                    className="min-h-[38px] rounded-2xl border border-[#B9DCF8] bg-[#EEF7FF] px-2 text-xs font-bold text-[#245482] transition hover:bg-[#DCEEFF] dark:border-[#2E4460] dark:bg-[#243248] dark:text-[#BAE0FF]"
                  >
                    💤 +5 Mnt
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSnooze(10)}
                    className="min-h-[38px] rounded-2xl border border-[#B9DCF8] bg-[#EEF7FF] px-2 text-xs font-bold text-[#245482] transition hover:bg-[#DCEEFF] dark:border-[#2E4460] dark:bg-[#243248] dark:text-[#BAE0FF]"
                  >
                    💤 +10 Mnt
                  </button>

                  <button
                    type="button"
                    data-sound="none"
                    onClick={() => {
                      setIsMuted((prev) => {
                        const next = !prev;
                        if (next) {
                          stopAlarmAudio();
                        } else {
                          const usedCustom = ringingReminder.customSoundId
                            ? playCustomSoundById(ringingReminder.customSoundId)
                            : false;
                          if (!usedCustom) {
                            playAlarmMelody(ringingReminder.ringtone);
                          }
                        }
                        return next;
                      });
                    }}
                    className={`min-h-[38px] rounded-2xl border px-2 text-xs font-bold transition ${
                      isMuted
                        ? "border-[#F5B5CC] bg-[#FFF0F6] text-[#B82E62] dark:border-[#4D324D] dark:bg-[#342336] dark:text-[#FF9EC2]"
                        : "border-[#E5D7DF] bg-[#FAF6F8] text-[#4A3D46] dark:border-[#393D54] dark:bg-[#2A2E42] dark:text-[#E2D8E6]"
                    }`}
                  >
                    {isMuted ? "🔇 Dibisukan" : "🔊 Bisukan"}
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
                        className="relative min-h-[46px] w-full overflow-hidden rounded-2xl bg-[#2A3142] px-4 text-xs font-bold text-white shadow-md select-none dark:bg-[#323750]"
                      >
                        <span
                          style={{ width: `${holdProgress}%` }}
                          className="pointer-events-none absolute inset-y-0 left-0 bg-gradient-to-r from-[#FF8FB7] to-[#EC4899] transition-[width] duration-75"
                        />
                        <span className="relative z-10 flex items-center justify-center gap-1.5">
                          <span>🛡️</span>
                          <span>
                            {holdProgress > 0
                              ? `Tahan terus... ${holdProgress}%`
                              : "Tahan 1,5 Detik untuk Matiin"}
                          </span>
                        </span>
                      </button>
                      {strictHint && (
                        <p className="mt-1.5 text-center text-[11px] font-semibold text-[#C9366E] dark:text-[#FF9EC2]">
                          Centang barang di atas buat matiin sekali klik, atau
                          tahan tombol di atas.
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
                          title: "Semua aman",
                          message: "Alarm dimatiin. Hati-hati di jalan ya.",
                          tone: "pink",
                        });
                      }}
                      className="min-h-[46px] w-full rounded-2xl bg-gradient-to-r from-[#FF8FB7] via-[#F472B6] to-[#5CA4EA] px-4 text-sm font-bold text-white shadow-md transition hover:brightness-105"
                    >
                      ✅ Semua Aman, Matiin Alarm
                    </button>
                  )}
                </div>

                <div className="mt-2.5 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      stopAndCloseAlarm();
                      setActiveTab("ceklis");
                    }}
                    className="text-[11px] font-bold text-[#6E5D6A] underline-offset-2 hover:underline dark:text-[#B5A9BA]"
                  >
                    Buka halaman ceklis lengkap →
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Toast Notification */}
        {toast && (
          <div
            key={toast.id}
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4"
          >
            <div
              className={`animate-toast-pop pointer-events-auto flex max-w-sm items-center gap-3 rounded-3xl border-2 bg-[#FFFDF9]/95 px-4 py-3 shadow-[0_14px_30px_rgba(236,72,153,0.18)] backdrop-blur-md dark:bg-[#1E2132]/95 ${
                toast.tone === "blue"
                  ? "border-[#7AB8F5]"
                  : "border-[#FF8FB7]"
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl text-lg ${
                  toast.tone === "blue"
                    ? "bg-[#E4F1FE] dark:bg-[#243652]"
                    : "bg-[#FDE6EF] dark:bg-[#38233A]"
                }`}
              >
                {toast.tone === "blue" ? "✅" : "💖"}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-sm font-bold leading-tight text-[#2A3142] dark:text-[#F7F2F9]">
                  {toast.title}
                </p>
                {toast.message && (
                  <p className="mt-0.5 line-clamp-2 text-xs font-medium text-[#635660] dark:text-[#B5A9BA]">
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

        {/* Celebration Modal */}
        {celebration && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={celebration.title}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A3142]/50 p-4 backdrop-blur-xs"
          >
            <div className="animate-modal-spring relative w-full max-w-xs overflow-hidden rounded-[30px] border-2 border-[#FF9EC2] bg-[#FFFDF9] p-6 text-center shadow-2xl dark:border-[#53354E] dark:bg-[#1E2132]">
              <div className="animate-pop-check mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-[#FFF0F6] to-[#EAF5FF] text-4xl dark:from-[#332236] dark:to-[#202E44]">
                🥳
              </div>

              <h2 className="font-display text-xl font-bold text-[#2A3142] dark:text-[#F7F2F9]">
                {celebration.title}
              </h2>

              {celebration.message && (
                <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#635660] dark:text-[#B5A9BA]">
                  {celebration.message}
                </p>
              )}

              <button
                type="button"
                onClick={() => setCelebration(null)}
                className="mt-5 min-h-[44px] w-full rounded-2xl bg-gradient-to-r from-[#FF8FB7] to-[#7AB8F5] px-5 text-sm font-bold text-white shadow-md transition hover:brightness-105"
              >
                Oke, gas
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}