"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";

type TabId =
  | "dashboard"
  | "fokus"
  | "ingatan"
  | "target"
  | "ceklis"
  | "brankas"
  | "pengaturan";

type SpotMode = "indoor" | "singgah";

type VaultTag = "Chat" | "Resep" | "Modul" | "Link" | "Lainnya";

interface ContextFocus {
  text: string;
  updatedAt: string | number;
}

interface IndoorSpot {
  id: string;
  item: string;
  location: string;
  note: string;
  createdAt: string | number;
  found: boolean;
}

interface SinggahLog {
  id: string;
  place: string;
  note: string;
  createdAt: string | number;
}

interface DailyTarget {
  text: string;
  note: string;
  done: boolean;
  updatedAt: string | number;
}

interface ChecklistItem {
  id: string;
  label: string;
  checked: boolean;
}

interface SituationChecklist {
  id: string;
  title: string;
  items: ChecklistItem[];
}

interface VaultItem {
  id: string;
  title: string;
  content: string;
  tag: VaultTag;
  archived: boolean;
  createdAt: string | number;
}

interface ReminderItem {
  id: string;
  title: string;
  time: string;
  enabled: boolean;
  earlyWarning: boolean;
  soundId: string;
}

interface CustomAlarmSound {
  id: string;
  name: string;
  dataUrl: string;
  createdAt: string | number;
}

interface ActiveAlarmAlert {
  id: string;
  title: string;
  time: string;
  soundId: string;
  isEarly: boolean;
  isTest: boolean;
}

const STORAGE_KEYS = {
  focus: "catet:context-focus:v1",
  memoryDrop: "catet:memory-drop:v1",
  indoorSpots: "catet:indoor-spots:v1",
  singgahLogs: "catet:singgah-logs:v1",
  target: "catet:daily-target:v1",
  checklists: "catet:quick-checklist:v1",
  vault: "catet:anti-sink-vault:v1",
  reminders: "catet:reminders:v1",
  soundEnabled: "catet:sound-enabled:v1",
  theme: "catet:theme:v1",
  customSounds: "catet:custom-alarm-sounds:v1",
} as const;

const MOBILE_TABS: readonly { id: TabId; label: string }[] = [
  { id: "dashboard", label: "Beranda" },
  { id: "ingatan", label: "Spot" },
  { id: "ceklis", label: "Alarm" },
  { id: "brankas", label: "Brankas" },
];

const SIDEBAR_TABS: readonly { id: TabId; label: string }[] = [
  { id: "dashboard", label: "Beranda" },
  { id: "fokus", label: "Fokus" },
  { id: "ingatan", label: "Spot & Singgah" },
  { id: "target", label: "Target Santai" },
  { id: "ceklis", label: "Alarm & Ceklis" },
  { id: "brankas", label: "Brankas" },
  { id: "pengaturan", label: "Pengaturan" },
];

const VAULT_TAGS: readonly VaultTag[] = [
  "Chat",
  "Resep",
  "Modul",
  "Link",
  "Lainnya",
];

const FOCUS_PRESETS: readonly string[] = [
  "Berresin revisi web bentar",
  "Bales chat penting dulu",
  "Baca materi 20 menit santai",
];

const DEFAULT_CHECKLISTS: SituationChecklist[] = [
  {
    id: "sit-kampus",
    title: "Berangkat Kuliah",
    items: [
      { id: "c-1", label: "Dompet & KTM", checked: false },
      { id: "c-2", label: "HP & charger", checked: false },
      { id: "c-3", label: "Kunci motor / helm", checked: false },
    ],
  },
  {
    id: "sit-keluar",
    title: "Keluar Bentar",
    items: [
      { id: "c-4", label: "Kunci rumah", checked: false },
      { id: "c-5", label: "Uang tunai / e-wallet aman", checked: false },
      { id: "c-6", label: "Listrik / kompor sudah cek", checked: false },
    ],
  },
];

const DEFAULT_REMINDERS: ReminderItem[] = [
  {
    id: "rem-default-1",
    title: "Cek barang sebelum keluar",
    time: "07:30",
    enabled: true,
    earlyWarning: true,
    soundId: "chime",
  },
];

const MAX_AUDIO_BYTES = 1_500_000;

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 7)}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(
  obj: Record<string, unknown>,
  keys: readonly string[],
  fallback = ""
): string {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === "string" && val.trim().length > 0) {
      return val;
    }
  }
  return fallback;
}

function readCreatedAt(obj: Record<string, unknown>): string | number {
  const raw = obj.createdAt ?? obj.updatedAt ?? obj.timestamp;
  if (typeof raw === "number" || typeof raw === "string") {
    return raw;
  }
  return Date.now();
}

function safeReadRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeWriteJson(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function safeParse(raw: string | null): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return raw;
  }
}

function normalizeFocus(raw: string | null): ContextFocus {
  const parsed = safeParse(raw);
  if (typeof parsed === "string") {
    return { text: parsed, updatedAt: "" };
  }
  if (isRecord(parsed)) {
    return {
      text: readString(parsed, ["text", "title", "focus", "label"], ""),
      updatedAt:
        typeof parsed.updatedAt === "string" ||
        typeof parsed.updatedAt === "number"
          ? parsed.updatedAt
          : "",
    };
  }
  return { text: "", updatedAt: "" };
}

function normalizeIndoorSpots(
  indoorRaw: string | null,
  memoryRaw: string | null
): IndoorSpot[] {
  const mapList = (parsed: unknown): IndoorSpot[] => {
    if (!Array.isArray(parsed)) return [];
    const results: IndoorSpot[] = [];
    for (const entry of parsed) {
      if (!isRecord(entry)) continue;
      const item = readString(entry, ["item", "title", "name", "text"]);
      const location = readString(
        entry,
        ["location", "spot", "room", "place"],
        "Di rumah"
      );
      if (!item) continue;
      results.push({
        id: readString(entry, ["id"], makeId("spot")),
        item,
        location,
        note: readString(entry, ["note", "detail", "description"], ""),
        createdAt: readCreatedAt(entry),
        found: Boolean(entry.found ?? entry.done ?? false),
      });
    }
    return results;
  };

  const indoorList = mapList(safeParse(indoorRaw));
  if (indoorList.length > 0) return indoorList;
  return mapList(safeParse(memoryRaw));
}

function normalizeSinggah(raw: string | null): SinggahLog[] {
  const parsed = safeParse(raw);
  if (!Array.isArray(parsed)) return [];
  const results: SinggahLog[] = [];
  for (const entry of parsed) {
    if (!isRecord(entry)) continue;
    const place = readString(entry, ["place", "location", "title", "name"]);
    if (!place) continue;
    results.push({
      id: readString(entry, ["id"], makeId("singgah")),
      place,
      note: readString(entry, ["note", "detail", "activity"], ""),
      createdAt: readCreatedAt(entry),
    });
  }
  return results;
}

function normalizeTarget(raw: string | null): DailyTarget {
  const parsed = safeParse(raw);
  if (typeof parsed === "string") {
    return { text: parsed, note: "", done: false, updatedAt: "" };
  }
  if (isRecord(parsed)) {
    return {
      text: readString(parsed, ["text", "title", "target"], ""),
      note: readString(parsed, ["note", "detail"], ""),
      done: Boolean(parsed.done ?? parsed.completed ?? false),
      updatedAt:
        typeof parsed.updatedAt === "string" ||
        typeof parsed.updatedAt === "number"
          ? parsed.updatedAt
          : "",
    };
  }
  return {
    text: "Satu hal ringan aja hari ini biar nggak overthinking.",
    note: "",
    done: false,
    updatedAt: "",
  };
}

function normalizeChecklistItems(rawItems: unknown): ChecklistItem[] {
  if (!Array.isArray(rawItems)) return [];
  const items: ChecklistItem[] = [];
  for (const entry of rawItems) {
    if (!isRecord(entry)) continue;
    const label = readString(entry, ["label", "text", "title", "name"]);
    if (!label) continue;
    items.push({
      id: readString(entry, ["id"], makeId("chk")),
      label,
      checked: Boolean(entry.checked ?? entry.done ?? false),
    });
  }
  return items;
}

function normalizeChecklists(raw: string | null): SituationChecklist[] {
  const parsed = safeParse(raw);
  if (Array.isArray(parsed)) {
    const groups: SituationChecklist[] = [];
    for (const entry of parsed) {
      if (!isRecord(entry)) continue;
      if (Array.isArray(entry.items)) {
        groups.push({
          id: readString(entry, ["id"], makeId("sit")),
          title: readString(entry, ["title", "name", "label"], "Ceklis"),
          items: normalizeChecklistItems(entry.items),
        });
      }
    }
    if (groups.length > 0) return groups;
    const flatItems = normalizeChecklistItems(parsed);
    if (flatItems.length > 0) {
      return [{ id: "sit-umum", title: "Sebelum Cabut", items: flatItems }];
    }
  }
  if (isRecord(parsed)) {
    const groups: SituationChecklist[] = [];
    for (const [key, val] of Object.entries(parsed)) {
      const items = normalizeChecklistItems(val);
      if (items.length > 0) {
        groups.push({ id: `sit-${key}`, title: key, items });
      }
    }
    if (groups.length > 0) return groups;
  }
  return DEFAULT_CHECKLISTS;
}

function normalizeVaultTag(raw: string): VaultTag {
  const lower = raw.toLowerCase();
  if (lower.includes("chat")) return "Chat";
  if (lower.includes("resep")) return "Resep";
  if (lower.includes("modul") || lower.includes("kuliah")) return "Modul";
  if (lower.includes("link") || lower.includes("url")) return "Link";
  return "Lainnya";
}

function normalizeVault(raw: string | null): VaultItem[] {
  const parsed = safeParse(raw);
  if (!Array.isArray(parsed)) return [];
  const items: VaultItem[] = [];
  for (const entry of parsed) {
    if (!isRecord(entry)) continue;
    const title = readString(entry, ["title", "name", "label"], "Catatan");
    const content = readString(entry, ["content", "text", "body", "url"], "");
    if (!title && !content) continue;
    items.push({
      id: readString(entry, ["id"], makeId("vault")),
      title,
      content,
      tag: normalizeVaultTag(
        readString(entry, ["tag", "category", "type"], "Lainnya")
      ),
      archived: Boolean(entry.archived ?? false),
      createdAt: readCreatedAt(entry),
    });
  }
  return items;
}

function normalizeReminders(raw: string | null): ReminderItem[] {
  const parsed = safeParse(raw);
  if (!Array.isArray(parsed)) return DEFAULT_REMINDERS;
  const list: ReminderItem[] = [];
  for (const entry of parsed) {
    if (!isRecord(entry)) continue;
    const time = readString(entry, ["time", "at"], "07:30");
    list.push({
      id: readString(entry, ["id"], makeId("rem")),
      title: readString(entry, ["title", "label", "text"], "Pengingat"),
      time: /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? time : "07:30",
      enabled: Boolean(entry.enabled ?? entry.active ?? true),
      earlyWarning: Boolean(entry.earlyWarning ?? true),
      soundId: readString(entry, ["soundId"], "chime"),
    });
  }
  return list;
}

function normalizeCustomSounds(raw: string | null): CustomAlarmSound[] {
  const parsed = safeParse(raw);
  if (!Array.isArray(parsed)) return [];
  const list: CustomAlarmSound[] = [];
  for (const entry of parsed) {
    if (!isRecord(entry)) continue;
    const dataUrl = readString(entry, ["dataUrl", "url", "src"]);
    if (!dataUrl) continue;
    list.push({
      id: readString(entry, ["id"], makeId("snd")),
      name: readString(entry, ["name", "title"], "Rekaman Alarm"),
      dataUrl,
      createdAt: readCreatedAt(entry),
    });
  }
  return list;
}

function normalizeTheme(raw: string | null): "light" | "dark" {
  const parsed = safeParse(raw);
  if (parsed === "dark" || raw === "dark") return "dark";
  return "light";
}

function normalizeBool(raw: string | null, fallback: boolean): boolean {
  const parsed = safeParse(raw);
  if (typeof parsed === "boolean") return parsed;
  if (parsed === "true" || raw === "true") return true;
  if (parsed === "false" || raw === "false") return false;
  return fallback;
}

function formatIndoDate(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);
}

function formatClockHHMM(date: Date): string {
  const h = String(date.getHours()).padStart(2, "0");
  const m = String(date.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

function addMinutesToHHMM(hhmm: string, delta: number): string {
  const parts = hhmm.split(":");
  const h = Number(parts[0] ?? 0);
  const m = Number(parts[1] ?? 0);
  const total = ((h * 60 + m + delta) % 1440 + 1440) % 1440;
  const nh = String(Math.floor(total / 60)).padStart(2, "0");
  const nm = String(total % 60).padStart(2, "0");
  return `${nh}:${nm}`;
}

function formatTimeLabel(value: string | number): string {
  if (value === "") return "";
  const ms = typeof value === "number" ? value : Date.parse(value);
  if (Number.isNaN(ms)) return "";
  const diffMin = Math.floor((Date.now() - ms) / 60000);
  if (diffMin < 1) return "Baru saja";
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
  }).format(new Date(ms));
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  try {
    return new AudioCtx();
  } catch {
    return null;
  }
}

function playClickSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(520, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(320, ctx.currentTime + 0.045);
  gain.gain.setValueAtTime(0.04, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.055);
}

function playDefaultChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const notes = [523.25, 659.25, 783.99];
  notes.forEach((freq, idx) => {
    const start = ctx.currentTime + idx * 0.16;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.11, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.42);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.45);
  });
}

function NavIcon({ id, active }: { id: TabId; active: boolean }) {
  const strokeWidth = active ? 2.2 : 1.75;
  const cls = "h-5 w-5 shrink-0";

  if (id === "dashboard") {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V19a1 1 0 0 0 1 1h4v-5h4v5h4a1 1 0 0 0 1-1V9.5" />
      </svg>
    );
  }
  if (id === "fokus") {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="12" cy="12" r="1" />
      </svg>
    );
  }
  if (id === "ingatan") {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 21s7-5.686 7-11a7 7 0 1 0-14 0c0 5.314 7 11 7 11Z" />
        <circle cx="12" cy="10" r="2.5" />
      </svg>
    );
  }
  if (id === "target") {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 20c0-5 3-9 8-10-1 5-4 8-8 10Z" />
        <path d="M12 20c0-5-3-9-8-10 1 5 4 8 8 10Z" />
        <path d="M12 20V6" />
      </svg>
    );
  }
  if (id === "ceklis") {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="13" r="7" />
        <path d="M12 9.5V13l2.5 1.5" />
        <path d="m5 4-2.5 2.5M19 4l2.5 2.5" />
      </svg>
    );
  }
  if (id === "brankas") {
    return (
      <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="4" y="10" width="16" height="10" rx="2.5" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </svg>
    );
  }
  return (
    <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  );
}

export default function HomePage() {
  const [hydrated, setHydrated] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>("dashboard");
  const [spotMode, setSpotMode] = useState<SpotMode>("indoor");
  const [dateLabel, setDateLabel] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [toast, setToast] = useState("");

  const [focus, setFocus] = useState<ContextFocus>({ text: "", updatedAt: "" });
  const [focusDraft, setFocusDraft] = useState("");

  const [indoorSpots, setIndoorSpots] = useState<IndoorSpot[]>([]);
  const [spotItemDraft, setSpotItemDraft] = useState("");
  const [spotLocationDraft, setSpotLocationDraft] = useState("");
  const [spotNoteDraft, setSpotNoteDraft] = useState("");

  const [singgahLogs, setSinggahLogs] = useState<SinggahLog[]>([]);
  const [singgahPlaceDraft, setSinggahPlaceDraft] = useState("");
  const [singgahNoteDraft, setSinggahNoteDraft] = useState("");

  const [target, setTarget] = useState<DailyTarget>({
    text: "Satu hal ringan aja hari ini biar nggak overthinking.",
    note: "",
    done: false,
    updatedAt: "",
  });
  const [targetDraft, setTargetDraft] = useState("");
  const [targetNoteDraft, setTargetNoteDraft] = useState("");

  const [checklists, setChecklists] = useState<SituationChecklist[]>(
    DEFAULT_CHECKLISTS
  );
  const [activeSituationId, setActiveSituationId] = useState("sit-kampus");
  const [newChecklistLabel, setNewChecklistLabel] = useState("");

  const [vaultItems, setVaultItems] = useState<VaultItem[]>([]);
  const [vaultTitle, setVaultTitle] = useState("");
  const [vaultContent, setVaultContent] = useState("");
  const [vaultTag, setVaultTag] = useState<VaultTag>("Chat");
  const [vaultFilterTag, setVaultFilterTag] = useState<VaultTag | "Semua">(
    "Semua"
  );
  const [vaultQuery, setVaultQuery] = useState("");
  const [showArchivedVault, setShowArchivedVault] = useState(false);

  const [reminders, setReminders] = useState<ReminderItem[]>(DEFAULT_REMINDERS);
  const [reminderTitle, setReminderTitle] = useState("");
  const [reminderTime, setReminderTime] = useState("08:00");
  const [reminderEarly, setReminderEarly] = useState(true);
  const [reminderSoundId, setReminderSoundId] = useState("chime");
  const [activeAlarm, setActiveAlarm] = useState<ActiveAlarmAlert | null>(null);

  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [notifPermission, setNotifPermission] = useState<
    NotificationPermission | "unsupported"
  >("default");

  const [customSounds, setCustomSounds] = useState<CustomAlarmSound[]>([]);
  const [soundNameDraft, setSoundNameDraft] = useState("");
  const [isRecording, setIsRecording] = useState(false);

  const firedRef = useRef<Set<string>>(new Set());
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast("");
    }, 2600);
  }, []);

  const triggerClick = useCallback(() => {
    if (soundEnabled) {
      playClickSound();
    }
  }, [soundEnabled]);

  const stopAlarmAudio = useCallback(() => {
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current.currentTime = 0;
      activeAudioRef.current = null;
    }
  }, []);

  const playSoundById = useCallback(
    (soundId: string) => {
      stopAlarmAudio();
      const found = customSounds.find((s) => s.id === soundId);
      if (found) {
        const audio = new Audio(found.dataUrl);
        audio.loop = false;
        activeAudioRef.current = audio;
        audio.play().catch(() => {
          playDefaultChime();
        });
        return;
      }
      playDefaultChime();
    },
    [customSounds, stopAlarmAudio]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const loadedFocus = normalizeFocus(safeReadRaw(STORAGE_KEYS.focus));
      const loadedIndoor = normalizeIndoorSpots(
        safeReadRaw(STORAGE_KEYS.indoorSpots),
        safeReadRaw(STORAGE_KEYS.memoryDrop)
      );
      const loadedSinggah = normalizeSinggah(
        safeReadRaw(STORAGE_KEYS.singgahLogs)
      );
      const loadedTarget = normalizeTarget(safeReadRaw(STORAGE_KEYS.target));
      const loadedChecklists = normalizeChecklists(
        safeReadRaw(STORAGE_KEYS.checklists)
      );
      const loadedVault = normalizeVault(safeReadRaw(STORAGE_KEYS.vault));
      const loadedReminders = normalizeReminders(
        safeReadRaw(STORAGE_KEYS.reminders)
      );
      const loadedSounds = normalizeCustomSounds(
        safeReadRaw(STORAGE_KEYS.customSounds)
      );
      const loadedTheme = normalizeTheme(safeReadRaw(STORAGE_KEYS.theme));
      const loadedSoundEnabled = normalizeBool(
        safeReadRaw(STORAGE_KEYS.soundEnabled),
        true
      );

      setFocus(loadedFocus);
      setFocusDraft(loadedFocus.text);
      setIndoorSpots(loadedIndoor);
      setSinggahLogs(loadedSinggah);
      setTarget(loadedTarget);
      setTargetDraft(loadedTarget.text);
      setTargetNoteDraft(loadedTarget.note);
      setChecklists(loadedChecklists);
      setActiveSituationId(loadedChecklists[0]?.id ?? "");
      setVaultItems(loadedVault);
      setReminders(loadedReminders);
      setCustomSounds(loadedSounds);
      setTheme(loadedTheme);
      setSoundEnabled(loadedSoundEnabled);
      setDateLabel(formatIndoDate(new Date()));

      if (typeof Notification !== "undefined") {
        setNotifPermission(Notification.permission);
      } else {
        setNotifPermission("unsupported");
      }

      setHydrated(true);
    }, 0);

    return () => {
      window.clearTimeout(timer);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      stopAlarmAudio();
    };
  }, [stopAlarmAudio]);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [hydrated, theme]);

  useEffect(() => {
    if (!hydrated) return;
    const intervalId = window.setInterval(() => {
      const now = new Date();
      const currentHHMM = formatClockHHMM(now);
      const dayStamp = now.toISOString().slice(0, 10);

      for (const rem of reminders) {
        if (!rem.enabled) continue;
        const earlyHHMM = addMinutesToHHMM(rem.time, -5);
        const isMain = currentHHMM === rem.time;
        const isEarly = rem.earlyWarning && currentHHMM === earlyHHMM;

        if (!isMain && !isEarly) continue;
        const fireKey = `${dayStamp}-${rem.id}-${currentHHMM}-${
          isEarly ? "early" : "main"
        }`;
        if (firedRef.current.has(fireKey)) continue;
        firedRef.current.add(fireKey);

        setActiveAlarm({
          id: rem.id,
          title: rem.title,
          time: rem.time,
          soundId: rem.soundId,
          isEarly,
          isTest: false,
        });
        playSoundById(rem.soundId);

        if (
          typeof Notification !== "undefined" &&
          Notification.permission === "granted"
        ) {
          try {
            new Notification(
              isEarly ? "5 menit lagi nih" : "Waktunya berangkat / cek!",
              { body: `${rem.title} (${rem.time})` }
            );
          } catch {
            showToast("Alarm berbunyi di halaman ini.");
          }
        }
      }
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [hydrated, reminders, playSoundById, showToast]);

  const activeReminderCount = useMemo(
    () => reminders.filter((r) => r.enabled).length,
    [reminders]
  );

  const openSpotCount = useMemo(
    () => indoorSpots.filter((s) => !s.found).length + singgahLogs.length,
    [indoorSpots, singgahLogs]
  );

  const activeVaultCount = useMemo(
    () => vaultItems.filter((v) => !v.archived).length,
    [vaultItems]
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { spots: [], singgah: [], vault: [] };
    return {
      spots: indoorSpots.filter(
        (s) =>
          s.item.toLowerCase().includes(q) ||
          s.location.toLowerCase().includes(q) ||
          s.note.toLowerCase().includes(q)
      ),
      singgah: singgahLogs.filter(
        (s) =>
          s.place.toLowerCase().includes(q) ||
          s.note.toLowerCase().includes(q)
      ),
      vault: vaultItems.filter(
        (v) =>
          v.title.toLowerCase().includes(q) ||
          v.content.toLowerCase().includes(q) ||
          v.tag.toLowerCase().includes(q)
      ),
    };
  }, [searchQuery, indoorSpots, singgahLogs, vaultItems]);

  const totalSearchHits =
    searchResults.spots.length +
    searchResults.singgah.length +
    searchResults.vault.length;

  const filteredVault = useMemo(() => {
    const q = vaultQuery.trim().toLowerCase();
    return vaultItems.filter((item) => {
      if (showArchivedVault ? !item.archived : item.archived) return false;
      if (vaultFilterTag !== "Semua" && item.tag !== vaultFilterTag) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.content.toLowerCase().includes(q) ||
        item.tag.toLowerCase().includes(q)
      );
    });
  }, [vaultItems, vaultQuery, vaultFilterTag, showArchivedVault]);

  const currentSituation = useMemo(() => {
    return (
      checklists.find((s) => s.id === activeSituationId) ?? checklists[0] ?? null
    );
  }, [checklists, activeSituationId]);

  const switchTab = (next: TabId) => {
    triggerClick();
    setActiveTab(next);
  };

  const isMobileTabActive = (tabId: TabId): boolean => {
    if (tabId === "dashboard") {
      return (
        activeTab === "dashboard" ||
        activeTab === "fokus" ||
        activeTab === "target"
      );
    }
    return activeTab === tabId;
  };

  const handleSaveFocus = (e: FormEvent) => {
    e.preventDefault();
    triggerClick();
    const next: ContextFocus = {
      text: focusDraft.trim(),
      updatedAt: Date.now(),
    };
    setFocus(next);
    safeWriteJson(STORAGE_KEYS.focus, next);
    showToast(next.text ? "Fokus aktif disimpan." : "Fokus dikosongkan.");
    setActiveTab("dashboard");
  };

  const handleAddIndoorSpot = (e: FormEvent) => {
    e.preventDefault();
    if (!spotItemDraft.trim()) return;
    triggerClick();
    const nextItem: IndoorSpot = {
      id: makeId("spot"),
      item: spotItemDraft.trim(),
      location: spotLocationDraft.trim() || "Kamar / meja",
      note: spotNoteDraft.trim(),
      createdAt: Date.now(),
      found: false,
    };
    const next = [nextItem, ...indoorSpots];
    setIndoorSpots(next);
    safeWriteJson(STORAGE_KEYS.indoorSpots, next);
    setSpotItemDraft("");
    setSpotLocationDraft("");
    setSpotNoteDraft("");
    showToast("Spot barang disimpan.");
  };

  const handleToggleSpotFound = (id: string) => {
    triggerClick();
    const next = indoorSpots.map((s) =>
      s.id === id ? { ...s, found: !s.found } : s
    );
    setIndoorSpots(next);
    safeWriteJson(STORAGE_KEYS.indoorSpots, next);
  };

  const handleDeleteSpot = (id: string) => {
    triggerClick();
    const next = indoorSpots.filter((s) => s.id !== id);
    setIndoorSpots(next);
    safeWriteJson(STORAGE_KEYS.indoorSpots, next);
  };

  const handleAddSinggah = (e: FormEvent) => {
    e.preventDefault();
    if (!singgahPlaceDraft.trim()) return;
    triggerClick();
    const nextItem: SinggahLog = {
      id: makeId("singgah"),
      place: singgahPlaceDraft.trim(),
      note: singgahNoteDraft.trim(),
      createdAt: Date.now(),
    };
    const next = [nextItem, ...singgahLogs];
    setSinggahLogs(next);
    safeWriteJson(STORAGE_KEYS.singgahLogs, next);
    setSinggahPlaceDraft("");
    setSinggahNoteDraft("");
    showToast("Jejak singgah dicatat.");
  };

  const handleDeleteSinggah = (id: string) => {
    triggerClick();
    const next = singgahLogs.filter((s) => s.id !== id);
    setSinggahLogs(next);
    safeWriteJson(STORAGE_KEYS.singgahLogs, next);
  };

  const handleSaveTarget = (e: FormEvent) => {
    e.preventDefault();
    triggerClick();
    const next: DailyTarget = {
      text: targetDraft.trim() || "Satu hal ringan aja hari ini.",
      note: targetNoteDraft.trim(),
      done: target.done,
      updatedAt: Date.now(),
    };
    setTarget(next);
    safeWriteJson(STORAGE_KEYS.target, next);
    showToast("Target santai diperbarui.");
  };

  const handleToggleTargetDone = () => {
    triggerClick();
    const next: DailyTarget = {
      ...target,
      done: !target.done,
      updatedAt: Date.now(),
    };
    setTarget(next);
    safeWriteJson(STORAGE_KEYS.target, next);
  };

  const handleToggleChecklistItem = (sitId: string, itemId: string) => {
    triggerClick();
    const next = checklists.map((sit) => {
      if (sit.id !== sitId) return sit;
      return {
        ...sit,
        items: sit.items.map((item) =>
          item.id === itemId ? { ...item, checked: !item.checked } : item
        ),
      };
    });
    setChecklists(next);
    safeWriteJson(STORAGE_KEYS.checklists, next);
  };

  const handleAddChecklistItem = (e: FormEvent) => {
    e.preventDefault();
    if (!currentSituation || !newChecklistLabel.trim()) return;
    triggerClick();
    const newItem: ChecklistItem = {
      id: makeId("chk"),
      label: newChecklistLabel.trim(),
      checked: false,
    };
    const next = checklists.map((sit) =>
      sit.id === currentSituation.id
        ? { ...sit, items: [...sit.items, newItem] }
        : sit
    );
    setChecklists(next);
    safeWriteJson(STORAGE_KEYS.checklists, next);
    setNewChecklistLabel("");
  };

  const handleResetSituation = (sitId: string) => {
    triggerClick();
    const next = checklists.map((sit) =>
      sit.id === sitId
        ? { ...sit, items: sit.items.map((i) => ({ ...i, checked: false })) }
        : sit
    );
    setChecklists(next);
    safeWriteJson(STORAGE_KEYS.checklists, next);
    showToast("Ceklis direset.");
  };

  const handleAddReminder = (e: FormEvent) => {
    e.preventDefault();
    if (!reminderTitle.trim()) return;
    triggerClick();
    const nextItem: ReminderItem = {
      id: makeId("rem"),
      title: reminderTitle.trim(),
      time: reminderTime,
      enabled: true,
      earlyWarning: reminderEarly,
      soundId: reminderSoundId,
    };
    const next = [nextItem, ...reminders];
    setReminders(next);
    safeWriteJson(STORAGE_KEYS.reminders, next);
    setReminderTitle("");
    showToast("Alarm ditambahkan.");
  };

  const handleToggleReminder = (id: string) => {
    triggerClick();
    const next = reminders.map((r) =>
      r.id === id ? { ...r, enabled: !r.enabled } : r
    );
    setReminders(next);
    safeWriteJson(STORAGE_KEYS.reminders, next);
  };

  const handleDeleteReminder = (id: string) => {
    triggerClick();
    const next = reminders.filter((r) => r.id !== id);
    setReminders(next);
    safeWriteJson(STORAGE_KEYS.reminders, next);
  };

  const handleTestAlarm = () => {
    triggerClick();
    const targetRem = reminders.find((r) => r.enabled) ?? reminders[0];
    const soundId = targetRem?.soundId ?? "chime";
    setActiveAlarm({
      id: targetRem?.id ?? "test",
      title: targetRem?.title ?? "Tes alarm catet gak sih?",
      time: targetRem?.time ?? formatClockHHMM(new Date()),
      soundId,
      isEarly: false,
      isTest: true,
    });
    playSoundById(soundId);
  };

  const handleSnoozeAlarm = () => {
    if (!activeAlarm) return;
    stopAlarmAudio();
    if (!activeAlarm.isTest) {
      const snoozedTime = addMinutesToHHMM(formatClockHHMM(new Date()), 5);
      const next = reminders.map((r) =>
        r.id === activeAlarm.id
          ? { ...r, time: snoozedTime, enabled: true }
          : r
      );
      setReminders(next);
      safeWriteJson(STORAGE_KEYS.reminders, next);
      showToast(`Ditunda sampai ${snoozedTime}.`);
    } else {
      showToast("Simulasi tunda 5 menit aktif.");
    }
    setActiveAlarm(null);
  };

  const handleDismissAlarm = () => {
    stopAlarmAudio();
    setActiveAlarm(null);
  };

  const handleAddVault = (e: FormEvent) => {
    e.preventDefault();
    if (!vaultTitle.trim() && !vaultContent.trim()) return;
    triggerClick();
    const nextItem: VaultItem = {
      id: makeId("vault"),
      title: vaultTitle.trim() || "Catatan cepat",
      content: vaultContent.trim(),
      tag: vaultTag,
      archived: false,
      createdAt: Date.now(),
    };
    const next = [nextItem, ...vaultItems];
    setVaultItems(next);
    safeWriteJson(STORAGE_KEYS.vault, next);
    setVaultTitle("");
    setVaultContent("");
    showToast("Tersimpan di Brankas.");
  };

  const handleToggleArchiveVault = (id: string) => {
    triggerClick();
    const next = vaultItems.map((v) =>
      v.id === id ? { ...v, archived: !v.archived } : v
    );
    setVaultItems(next);
    safeWriteJson(STORAGE_KEYS.vault, next);
  };

  const handleDeleteVault = (id: string) => {
    triggerClick();
    const next = vaultItems.filter((v) => v.id !== id);
    setVaultItems(next);
    safeWriteJson(STORAGE_KEYS.vault, next);
  };

  const handleCopyVault = async (text: string) => {
    triggerClick();
    try {
      await navigator.clipboard.writeText(text);
      showToast("Disalin ke clipboard.");
    } catch {
      showToast("Gagal menyalin teks.");
    }
  };

  const handleToggleTheme = () => {
    triggerClick();
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    safeWriteJson(STORAGE_KEYS.theme, next);
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    safeWriteJson(STORAGE_KEYS.soundEnabled, next);
    if (next) {
      playClickSound();
    }
  };

  const handleRequestNotification = async () => {
    triggerClick();
    if (typeof Notification === "undefined") {
      setNotifPermission("unsupported");
      showToast("Browser tidak mendukung notifikasi.");
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setNotifPermission(result);
      showToast(
        result === "granted"
          ? "Notifikasi aktif."
          : "Izin notifikasi belum diberikan."
      );
    } catch {
      showToast("Gagal meminta izin notifikasi.");
    }
  };

  const saveUploadedSound = (name: string, dataUrl: string) => {
    const nextSound: CustomAlarmSound = {
      id: makeId("snd"),
      name: name.trim() || "Suara kustom",
      dataUrl,
      createdAt: Date.now(),
    };
    const next = [nextSound, ...customSounds];
    const ok = safeWriteJson(STORAGE_KEYS.customSounds, next);
    if (!ok) {
      showToast("Memori browser penuh. Pakai audio yang lebih pendek.");
      return;
    }
    setCustomSounds(next);
    setReminderSoundId(nextSound.id);
    setSoundNameDraft("");
    showToast("Nada alarm kustom tersimpan.");
  };

  const handleUploadAudio = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > MAX_AUDIO_BYTES) {
      showToast("Ukuran file maksimal 1,5 MB agar aman di localStorage.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        saveUploadedSound(soundNameDraft || file.name, reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleStartRecording = async () => {
    triggerClick();
    if (
      typeof window === "undefined" ||
      !navigator.mediaDevices ||
      typeof MediaRecorder === "undefined"
    ) {
      showToast("Rekam suara tidak didukung di browser ini.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev: BlobEvent) => {
        if (ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        if (blob.size > MAX_AUDIO_BYTES) {
          showToast("Rekaman terlalu besar. Rekam singkat saja (5-15 detik).");
          return;
        }
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === "string") {
            saveUploadedSound(
              soundNameDraft || `Rekaman ${formatClockHHMM(new Date())}`,
              reader.result
            );
          }
        };
        reader.readAsDataURL(blob);
      };

      recorder.start();
      setIsRecording(true);
      showToast("Merekam suara...");
    } catch {
      showToast("Izin mikrofon ditolak.");
    }
  };

  const handleStopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleDeleteCustomSound = (id: string) => {
    triggerClick();
    const next = customSounds.filter((s) => s.id !== id);
    setCustomSounds(next);
    safeWriteJson(STORAGE_KEYS.customSounds, next);
    if (reminderSoundId === id) {
      setReminderSoundId("chime");
    }
  };

  return (
    <div className="min-h-dvh bg-gradient-to-br from-[#FCEEF5] via-[#FAF7FA] to-[#E9F3FE] text-[#2D2A32] transition-colors dark:from-[#16121B] dark:via-[#18141F] dark:to-[#111824] dark:text-[#F4F1F8]">
      <div className="mx-auto flex min-h-dvh max-w-6xl">
        <aside className="hidden w-64 shrink-0 flex-col border-r border-[#EEDEE7]/80 bg-white/65 px-4 py-6 backdrop-blur-md dark:border-white/10 dark:bg-[#1B1722]/70 lg:flex">
          <div className="px-2">
            <h2 className="text-2xl font-bold tracking-tight">
              catet gak sih<span className="text-[#E05C94]">?</span>
            </h2>
            <p className="mt-1 text-xs text-[#7B7482] dark:text-[#A9A1B3]">
              {dateLabel || "Biar nggak lupa dan tetap santai"}
            </p>
          </div>

          <nav className="mt-8 space-y-1" aria-label="Menu samping">
            {SIDEBAR_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => switchTab(tab.id)}
                  className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition ${
                    active
                      ? "bg-[#FCEEF5] text-[#D85A8B] shadow-sm dark:bg-pink-500/15 dark:text-pink-300"
                      : "text-[#6D6674] hover:bg-white/80 dark:text-[#BDB6C7] dark:hover:bg-white/5"
                  }`}
                >
                  <NavIcon id={tab.id} active={active} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleTestAlarm}
            className="mt-auto rounded-2xl bg-[#EC76AD] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#DF639D]"
          >
            Tes Alarm ({activeReminderCount})
          </button>
        </aside>

        <main className="mx-auto w-full max-w-xl flex-1 px-4 pt-5 pb-28 lg:max-w-3xl lg:px-8 lg:pt-8 lg:pb-10">
          <header className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h1 className="text-[26px] leading-tight font-bold tracking-tight">
                catet gak sih<span className="text-[#E05C94]">?</span>
              </h1>
              <p className="mt-0.5 text-xs font-medium text-[#7B7482] dark:text-[#A9A1B3]">
                {dateLabel || "Hari ini"}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTestAlarm}
                className="flex h-9 items-center gap-1.5 rounded-full bg-[#EC76AD] px-3.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#DF639D]"
              >
                <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
                <span>Tes Alarm ({activeReminderCount})</span>
              </button>

              <button
                type="button"
                onClick={() => switchTab("pengaturan")}
                aria-label="Pengaturan"
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border shadow-sm transition ${
                  activeTab === "pengaturan"
                    ? "border-[#EC76AD] bg-[#FCEEF5] text-[#D85A8B] dark:border-pink-400/50 dark:bg-pink-500/20 dark:text-pink-300"
                    : "border-[#EEDEE7] bg-white/90 text-[#68626B] hover:bg-[#FCEEF5] dark:border-white/10 dark:bg-white/5 dark:text-[#D5CFD9]"
                }`}
              >
                <NavIcon id="pengaturan" active={activeTab === "pengaturan"} />
              </button>
            </div>
          </header>

          {activeTab === "dashboard" && (
            <div className="space-y-3.5">
              <div className="relative">
                <svg
                  className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#9B93A2]"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari catatan, resep, atau link..."
                  className="w-full rounded-full border border-white/80 bg-white/90 py-2.5 pr-4 pl-10 text-sm text-[#2D2A32] shadow-sm outline-none placeholder:text-[#9890A0] focus:border-[#EC76AD] dark:border-white/10 dark:bg-[#231D2B]/90 dark:text-[#F4F1F8]"
                />
              </div>

              {searchQuery.trim().length > 0 && (
                <section className="rounded-3xl border border-white/80 bg-white/90 p-4 shadow-sm dark:border-white/10 dark:bg-[#231D2B]/90">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#7B7482] dark:text-[#BDB6C7]">
                      Hasil pencarian ({totalSearchHits})
                    </span>
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="text-xs font-medium text-[#D85A8B]"
                    >
                      Tutup
                    </button>
                  </div>
                  {totalSearchHits === 0 ? (
                    <p className="text-xs text-[#8D8594]">
                      Belum ada catatan yang cocok.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {searchResults.spots.slice(0, 3).map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setSpotMode("indoor");
                            switchTab("ingatan");
                          }}
                          className="block w-full rounded-2xl bg-[#FCEEF5]/70 px-3 py-2 text-left text-xs dark:bg-white/5"
                        >
                          <span className="font-semibold">{s.item}</span>
                          <span className="text-[#7B7482] dark:text-[#A9A1B3]">
                            {" "}
                            · {s.location}
                          </span>
                        </button>
                      ))}
                      {searchResults.singgah.slice(0, 2).map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setSpotMode("singgah");
                            switchTab("ingatan");
                          }}
                          className="block w-full rounded-2xl bg-[#E9F3FE]/80 px-3 py-2 text-left text-xs dark:bg-white/5"
                        >
                          <span className="font-semibold">{s.place}</span>
                          {s.note && (
                            <span className="text-[#7B7482] dark:text-[#A9A1B3]">
                              {" "}
                              · {s.note}
                            </span>
                          )}
                        </button>
                      ))}
                      {searchResults.vault.slice(0, 3).map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setVaultQuery(searchQuery);
                            switchTab("brankas");
                          }}
                          className="block w-full rounded-2xl bg-[#F4F1F8] px-3 py-2 text-left text-xs dark:bg-white/5"
                        >
                          <span className="font-semibold">{v.title}</span>
                          <span className="text-[#7B7482] dark:text-[#A9A1B3]">
                            {" "}
                            · {v.tag}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </section>
              )}

              <section className="rounded-[28px] bg-gradient-to-br from-[#FF7BB0] via-[#E498EE] to-[#8CC3FF] p-5 text-white shadow-md">
                <p className="text-xs italic opacity-95">
                  pelan-pelan, satu hal aja dulu
                </p>
                <h2 className="mt-2 text-2xl leading-snug font-bold">
                  {focus.text || "Belum nulis lagi ngerjain apa sekarang."}
                </h2>
                <p className="mt-2 text-xs leading-relaxed opacity-90">
                  {focus.text && focus.updatedAt
                    ? `Terakhir dipasang ${formatTimeLabel(focus.updatedAt)}.`
                    : "Pasang 1 fokus biar nggak gampang ke-distract pas pindah tab."}
                </p>
                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setFocusDraft(focus.text);
                      switchTab("fokus");
                    }}
                    className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#D85A8B] shadow-sm transition hover:bg-white/90"
                  >
                    {focus.text ? "Ganti fokus" : "Pasang fokus"}
                  </button>
                  <button
                    type="button"
                    onClick={() => switchTab("ceklis")}
                    className="rounded-full border border-white/60 bg-white/15 px-4 py-2 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-white/25"
                  >
                    Atur alarm
                  </button>
                </div>
              </section>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <section className="rounded-3xl border border-white/80 bg-white/90 p-4 shadow-sm dark:border-white/10 dark:bg-[#231D2B]/90">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#FCEEF5] px-2.5 py-1 text-[11px] font-semibold text-[#D85A8B] dark:bg-pink-500/15 dark:text-pink-300">
                      {openSpotCount} titipan
                    </span>
                    <button
                      type="button"
                      onClick={() => switchTab("ingatan")}
                      className="text-xs font-semibold text-[#D85A8B] dark:text-pink-300"
                    >
                      Buka
                    </button>
                  </div>
                  <h3 className="mt-3 text-lg font-bold">
                    Spot Barang & Singgah
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs text-[#6E6775] dark:text-[#B4ACBD]">
                    Catat posisi barang di kamar atau meja, plus jejak singgah
                    di luar.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSpotMode("indoor");
                      switchTab("ingatan");
                    }}
                    className="mt-3.5 w-full rounded-full bg-[#EC76AD] py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#DF639D]"
                  >
                    + Catat spot barang
                  </button>
                </section>

                <section className="rounded-3xl border border-white/80 bg-white/90 p-4 shadow-sm dark:border-white/10 dark:bg-[#231D2B]/90">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#E3F1FE] px-2.5 py-1 text-[11px] font-semibold text-[#3C86CC] dark:bg-sky-500/15 dark:text-sky-300">
                      {target.done ? "Selesai" : "1 Target"}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setTargetDraft(target.text);
                        setTargetNoteDraft(target.note);
                        switchTab("target");
                      }}
                      className="text-xs font-semibold text-[#3C86CC] dark:text-sky-300"
                    >
                      Atur
                    </button>
                  </div>
                  <h3 className="mt-3 text-lg font-bold">Target Santai</h3>
                  <p
                    className={`mt-1 line-clamp-2 text-xs ${
                      target.done
                        ? "text-[#8D8594] line-through"
                        : "text-[#6E6775] dark:text-[#B4ACBD]"
                    }`}
                  >
                    {target.text}
                  </p>
                  <button
                    type="button"
                    onClick={handleToggleTargetDone}
                    className={`mt-3.5 w-full rounded-full py-2 text-xs font-semibold transition ${
                      target.done
                        ? "bg-[#E9F3FE] text-[#3C86CC] dark:bg-sky-500/15 dark:text-sky-300"
                        : "bg-[#65AEF2] text-white shadow-sm hover:bg-[#529EE6]"
                    }`}
                  >
                    {target.done ? "Tandai belum selesai" : "Tandai selesai"}
                  </button>
                </section>
              </div>

              <section className="flex items-center justify-between rounded-3xl border border-white/80 bg-white/85 px-4 py-3.5 shadow-sm dark:border-white/10 dark:bg-[#231D2B]/85">
                <div>
                  <h3 className="text-sm font-bold">Brankas Anti-Kelelep</h3>
                  <p className="text-xs text-[#7B7482] dark:text-[#A9A1B3]">
                    {activeVaultCount} catatan, resep, modul, atau link aman.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => switchTab("brankas")}
                  className="shrink-0 rounded-full bg-[#FCEEF5] px-3.5 py-2 text-xs font-semibold text-[#D85A8B] dark:bg-pink-500/15 dark:text-pink-300"
                >
                  Buka
                </button>
              </section>
            </div>
          )}

          {activeTab === "fokus" && (
            <section className="space-y-4 rounded-3xl border border-white/80 bg-white/90 p-5 shadow-sm dark:border-white/10 dark:bg-[#231D2B]/90">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">Jangkar Fokus</h2>
                <button
                  type="button"
                  onClick={() => switchTab("dashboard")}
                  className="text-xs font-medium text-[#7B7482] dark:text-[#A9A1B3]"
                >
                  Kembali
                </button>
              </div>
              <form onSubmit={handleSaveFocus} className="space-y-3">
                <textarea
                  rows={3}
                  value={focusDraft}
                  onChange={(e) => setFocusDraft(e.target.value)}
                  placeholder="Lagi mau ngerjain satu hal apa sekarang?"
                  className="w-full rounded-2xl border border-[#EEDEE7] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#EC76AD] dark:border-white/10 dark:bg-[#191520]"
                />
                <div className="flex flex-wrap gap-2">
                  {FOCUS_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setFocusDraft(preset)}
                      className="rounded-full bg-[#FCEEF5] px-3 py-1.5 text-xs font-medium text-[#B84C7B] dark:bg-pink-500/15 dark:text-pink-300"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 rounded-full bg-[#EC76AD] py-2.5 text-xs font-semibold text-white shadow-sm"
                  >
                    Simpan fokus
                  </button>
                  {focus.text && (
                    <button
                      type="button"
                      onClick={() => {
                        setFocusDraft("");
                        const empty = { text: "", updatedAt: Date.now() };
                        setFocus(empty);
                        safeWriteJson(STORAGE_KEYS.focus, empty);
                        showToast("Fokus dikosongkan.");
                      }}
                      className="rounded-full border border-[#EEDEE7] px-4 py-2.5 text-xs font-semibold text-[#7B7482] dark:border-white/10"
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </form>
            </section>
          )}

          {activeTab === "ingatan" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-1.5 rounded-full bg-white/80 p-1 shadow-sm dark:bg-[#231D2B]/80">
                <button
                  type="button"
                  onClick={() => {
                    triggerClick();
                    setSpotMode("indoor");
                  }}
                  className={`rounded-full py-2 text-xs font-semibold transition ${
                    spotMode === "indoor"
                      ? "bg-[#EC76AD] text-white"
                      : "text-[#6E6775] dark:text-[#BDB6C7]"
                  }`}
                >
                  Spot Barang ({indoorSpots.filter((s) => !s.found).length})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerClick();
                    setSpotMode("singgah");
                  }}
                  className={`rounded-full py-2 text-xs font-semibold transition ${
                    spotMode === "singgah"
                      ? "bg-[#65AEF2] text-white"
                      : "text-[#6E6775] dark:text-[#BDB6C7]"
                  }`}
                >
                  Jejak Singgah ({singgahLogs.length})
                </button>
              </div>

              {spotMode === "indoor" ? (
                <div className="space-y-4">
                  <form
                    onSubmit={handleAddIndoorSpot}
                    className="space-y-2.5 rounded-3xl border border-white/80 bg-white/90 p-4 shadow-sm dark:border-white/10 dark:bg-[#231D2B]/90"
                  >
                    <h2 className="text-sm font-bold">
                      Taruh barang di mana barusan?
                    </h2>
                    <input
                      value={spotItemDraft}
                      onChange={(e) => setSpotItemDraft(e.target.value)}
                      placeholder="Nama barang (contoh: Kunci motor)"
                      className="w-full rounded-2xl border border-[#EEDEE7] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#EC76AD] dark:border-white/10 dark:bg-[#191520]"
                    />
                    <input
                      value={spotLocationDraft}
                      onChange={(e) => setSpotLocationDraft(e.target.value)}
                      placeholder="Spot ruangan (contoh: Laci meja belajar)"
                      className="w-full rounded-2xl border border-[#EEDEE7] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#EC76AD] dark:border-white/10 dark:bg-[#191520]"
                    />
                    <input
                      value={spotNoteDraft}
                      onChange={(e) => setSpotNoteDraft(e.target.value)}
                      placeholder="Catatan opsional"
                      className="w-full rounded-2xl border border-[#EEDEE7] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#EC76AD] dark:border-white/10 dark:bg-[#191520]"
                    />
                    <button
                      type="submit"
                      className="w-full rounded-full bg-[#EC76AD] py-2.5 text-xs font-semibold text-white"
                    >
                      Simpan spot barang
                    </button>
                  </form>

                  <div className="space-y-2.5">
                    {indoorSpots.length === 0 ? (
                      <p className="rounded-3xl border border-dashed border-[#DFCFD8] py-8 text-center text-xs text-[#8D8594] dark:border-white/10">
                        Belum ada titipan barang.
                      </p>
                    ) : (
                      indoorSpots.map((spot) => (
                        <article
                          key={spot.id}
                          className="flex items-start justify-between gap-3 rounded-3xl border border-white/80 bg-white/90 p-4 shadow-sm dark:border-white/10 dark:bg-[#231D2B]/90"
                        >
                          <div className="min-w-0">
                            <p
                              className={`text-sm font-bold ${
                                spot.found ? "text-[#9890A0] line-through" : ""
                              }`}
                            >
                              {spot.item}
                            </p>
                            <p className="mt-0.5 text-xs text-[#D85A8B] dark:text-pink-300">
                              {spot.location}
                            </p>
                            {spot.note && (
                              <p className="mt-1 text-xs text-[#6E6775] dark:text-[#BDB6C7]">
                                {spot.note}
                              </p>
                            )}
                            <p className="mt-1 text-[11px] text-[#9890A0]">
                              {formatTimeLabel(spot.createdAt)}
                            </p>
                          </div>
                          <div className="flex shrink-0 flex-col gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleSpotFound(spot.id)}
                              className="rounded-full bg-[#FCEEF5] px-3 py-1 text-[11px] font-semibold text-[#D85A8B] dark:bg-pink-500/15 dark:text-pink-300"
                            >
                              {spot.found ? "Balikin" : "Ketemu"}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSpot(spot.id)}
                              className="rounded-full bg-[#F5F2F6] px-3 py-1 text-[11px] text-[#7B7482] dark:bg-white/5 dark:text-[#A9A1B3]"
                            >
                              Hapus
                            </button>
                          </div>
                        </article>
                      ))
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <form
                    onSubmit={handleAddSinggah}
                    className="space-y-2.5 rounded-3xl border border-white/80 bg-white/90 p-4 shadow-sm dark:border-white/10 dark:bg-[#231D2B]/90"
                  >
                    <h2 className="text-sm font-bold">
                      Catat jejak singgah di luar
                    </h2>
                    <input
                      value={singgahPlaceDraft}
                      onChange={(e) => setSinggahPlaceDraft(e.target.value)}
                      placeholder="Tempat (contoh: Parkiran kampus gedung B)"
                      className="w-full rounded-2xl border border-[#DCEBFA] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#65AEF2] dark:border-white/10 dark:bg-[#191520]"
                    />
                    <input
                      value={singgahNoteDraft}
                      onChange={(e) => setSinggahNoteDraft(e.target.value)}
                      placeholder="Catatan singkat (contoh: baris ke-3 dekat pohon)"
                      className="w-full rounded-2xl border border-[#DCEBFA] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#65AEF2] dark:border-white/10 dark:bg-[#191520]"
                    />
                    <button
                      type="submit"
                      className="w-full rounded-full bg-[#65AEF2] py-2.5 text-xs font-semibold text-white"
                    >
                      Simpan jejak singgah
                    </button>
                  </form>

                  <div className="space-y-2.5">
                    {singgahLogs.length === 0 ? (
                      <p className="rounded-3xl border border-dashed border-[#CFE2F6] py-8 text-center text-xs text-[#8D8594] dark:border-white/10">
                        Belum ada jejak singgah tercatat.
                      </p>
                    ) : (
                      singgahLogs.map((log) => (
                        <article
                          key={log.id}
                          className="flex items-start justify-between gap-3 rounded-3xl border border-white/80 bg-white/90 p-4 shadow-sm dark:border-white/10 dark:bg-[#231D2B]/90"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-bold">{log.place}</p>
                            {log.note && (
                              <p className="mt-1 text-xs text-[#6E6775] dark:text-[#BDB6C7]">
                                {log.note}
                              </p>
                            )}
                            <p className="mt-1 text-[11px] text-[#9890A0]">
                              {formatTimeLabel(log.createdAt)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteSinggah(log.id)}
                            className="shrink-0 rounded-full bg-[#F5F2F6] px-3 py-1 text-[11px] text-[#7B7482] dark:bg-white/5 dark:text-[#A9A1B3]"
                          >
                            Hapus
                          </button>
                        </article>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === "target" && (
            <section className="space-y-4 rounded-3xl border border-white/80 bg-white/90 p-5 shadow-sm dark:border-white/10 dark:bg-[#231D2B]/90">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold">Target Santai Hari Ini</h2>
                <button
                  type="button"
                  onClick={() => switchTab("dashboard")}
                  className="text-xs font-medium text-[#7B7482] dark:text-[#A9A1B3]"
                >
                  Kembali
                </button>
              </div>
              <form onSubmit={handleSaveTarget} className="space-y-3">
                <input
                  value={targetDraft}
                  onChange={(e) => setTargetDraft(e.target.value)}
                  placeholder="Satu target ringan hari ini..."
                  className="w-full rounded-2xl border border-[#DCEBFA] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#65AEF2] dark:border-white/10 dark:bg-[#191520]"
                />
                <textarea
                  rows={2}
                  value={targetNoteDraft}
                  onChange={(e) => setTargetNoteDraft(e.target.value)}
                  placeholder="Catatan kecil (opsional)"
                  className="w-full rounded-2xl border border-[#DCEBFA] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#65AEF2] dark:border-white/10 dark:bg-[#191520]"
                />
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 rounded-full bg-[#65AEF2] py-2.5 text-xs font-semibold text-white"
                  >
                    Simpan target
                  </button>
                  <button
                    type="button"
                    onClick={handleToggleTargetDone}
                    className="rounded-full bg-[#E3F1FE] px-4 py-2.5 text-xs font-semibold text-[#3C86CC] dark:bg-sky-500/15 dark:text-sky-300"
                  >
                    {target.done ? "Buka lagi" : "Selesai"}
                  </button>
                </div>
              </form>
            </section>
          )}

          {activeTab === "ceklis" && (
            <div className="space-y-4">
              <section className="space-y-3 rounded-3xl border border-white/80 bg-white/90 p-4 shadow-sm dark:border-white/10 dark:bg-[#231D2B]/90">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold">Smart Alarm</h2>
                  <button
                    type="button"
                    onClick={handleTestAlarm}
                    className="rounded-full bg-[#FCEEF5] px-3 py-1 text-[11px] font-semibold text-[#D85A8B] dark:bg-pink-500/15 dark:text-pink-300"
                  >
                    Tes bunyi
                  </button>
                </div>

                <form onSubmit={handleAddReminder} className="space-y-2.5">
                  <input
                    value={reminderTitle}
                    onChange={(e) => setReminderTitle(e.target.value)}
                    placeholder="Judul pengingat (contoh: Siap berangkat kuliah)"
                    className="w-full rounded-2xl border border-[#EEDEE7] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#EC76AD] dark:border-white/10 dark:bg-[#191520]"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="time"
                      value={reminderTime}
                      onChange={(e) => setReminderTime(e.target.value)}
                      className="rounded-2xl border border-[#EEDEE7] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#EC76AD] dark:border-white/10 dark:bg-[#191520]"
                    />
                    <select
                      value={reminderSoundId}
                      onChange={(e) => setReminderSoundId(e.target.value)}
                      className="rounded-2xl border border-[#EEDEE7] bg-white px-3 py-2 text-sm outline-none focus:border-[#EC76AD] dark:border-white/10 dark:bg-[#191520]"
                    >
                      <option value="chime">Nada Chime Lembut</option>
                      {customSounds.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <label className="flex items-center gap-2 text-xs text-[#6E6775] dark:text-[#BDB6C7]">
                    <input
                      type="checkbox"
                      checked={reminderEarly}
                      onChange={(e) => setReminderEarly(e.target.checked)}
                      className="h-4 w-4 rounded accent-[#EC76AD]"
                    />
                    Peringatan dini 5 menit sebelumnya
                  </label>
                  <button
                    type="submit"
                    className="w-full rounded-full bg-[#EC76AD] py-2.5 text-xs font-semibold text-white"
                  >
                    + Tambah alarm
                  </button>
                </form>

                <div className="space-y-2 pt-1">
                  {reminders.length === 0 ? (
                    <p className="text-xs text-[#8D8594]">
                      Belum ada alarm aktif.
                    </p>
                  ) : (
                    reminders.map((rem) => (
                      <div
                        key={rem.id}
                        className="flex items-center justify-between gap-3 rounded-2xl bg-[#FAF6FA] px-3.5 py-2.5 dark:bg-white/5"
                      >
                        <div className="min-w-0">
                          <p className="text-lg leading-none font-bold">
                            {rem.time}
                          </p>
                          <p className="mt-1 truncate text-xs text-[#6E6775] dark:text-[#BDB6C7]">
                            {rem.title}
                            {rem.earlyWarning ? " · H-5 mnt" : ""}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleReminder(rem.id)}
                            className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                              rem.enabled
                                ? "bg-[#EC76AD] text-white"
                                : "bg-[#E9E4EC] text-[#7B7482] dark:bg-white/10 dark:text-[#A9A1B3]"
                            }`}
                          >
                            {rem.enabled ? "Aktif" : "Mati"}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteReminder(rem.id)}
                            className="text-[11px] text-[#8D8594] hover:text-[#D85A8B]"
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>

              <section className="space-y-3 rounded-3xl border border-white/80 bg-white/90 p-4 shadow-sm dark:border-white/10 dark:bg-[#231D2B]/90">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold">Cek Sebelum Cabut</h2>
                  {currentSituation && (
                    <button
                      type="button"
                      onClick={() => handleResetSituation(currentSituation.id)}
                      className="text-xs font-medium text-[#3C86CC] dark:text-sky-300"
                    >
                      Reset
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {checklists.map((sit) => (
                    <button
                      key={sit.id}
                      type="button"
                      onClick={() => {
                        triggerClick();
                        setActiveSituationId(sit.id);
                      }}
                      className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                        currentSituation?.id === sit.id
                          ? "bg-[#65AEF2] text-white"
                          : "bg-[#E9F3FE] text-[#3C86CC] dark:bg-sky-500/15 dark:text-sky-300"
                      }`}
                    >
                      {sit.title}
                    </button>
                  ))}
                </div>

                {currentSituation && (
                  <>
                    <div className="space-y-2">
                      {currentSituation.items.map((item) => (
                        <label
                          key={item.id}
                          className="flex cursor-pointer items-center gap-3 rounded-2xl bg-[#F5F9FE] px-3.5 py-2.5 text-sm dark:bg-white/5"
                        >
                          <input
                            type="checkbox"
                            checked={item.checked}
                            onChange={() =>
                              handleToggleChecklistItem(
                                currentSituation.id,
                                item.id
                              )
                            }
                            className="h-4 w-4 rounded accent-[#65AEF2]"
                          />
                          <span
                            className={
                              item.checked
                                ? "text-[#9890A0] line-through"
                                : ""
                            }
                          >
                            {item.label}
                          </span>
                        </label>
                      ))}
                    </div>

                    <form
                      onSubmit={handleAddChecklistItem}
                      className="flex gap-2"
                    >
                      <input
                        value={newChecklistLabel}
                        onChange={(e) => setNewChecklistLabel(e.target.value)}
                        placeholder="Tambah barang ceklis..."
                        className="flex-1 rounded-full border border-[#DCEBFA] bg-white px-3.5 py-2 text-xs outline-none focus:border-[#65AEF2] dark:border-white/10 dark:bg-[#191520]"
                      />
                      <button
                        type="submit"
                        className="rounded-full bg-[#65AEF2] px-4 py-2 text-xs font-semibold text-white"
                      >
                        Tambah
                      </button>
                    </form>
                  </>
                )}
              </section>
            </div>
          )}

          {activeTab === "brankas" && (
            <div className="space-y-4">
              <form
                onSubmit={handleAddVault}
                className="space-y-2.5 rounded-3xl border border-white/80 bg-white/90 p-4 shadow-sm dark:border-white/10 dark:bg-[#231D2B]/90"
              >
                <h2 className="text-base font-bold">Brankas Anti-Kelelep</h2>
                <input
                  value={vaultTitle}
                  onChange={(e) => setVaultTitle(e.target.value)}
                  placeholder="Judul (contoh: Resep nasi goreng / link modul)"
                  className="w-full rounded-2xl border border-[#EEDEE7] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#EC76AD] dark:border-white/10 dark:bg-[#191520]"
                />
                <textarea
                  rows={3}
                  value={vaultContent}
                  onChange={(e) => setVaultContent(e.target.value)}
                  placeholder="Tempel potongan chat, resep, modul, atau link..."
                  className="w-full rounded-2xl border border-[#EEDEE7] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#EC76AD] dark:border-white/10 dark:bg-[#191520]"
                />
                <div className="flex flex-wrap gap-1.5">
                  {VAULT_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setVaultTag(tag)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                        vaultTag === tag
                          ? "bg-[#EC76AD] text-white"
                          : "bg-[#FCEEF5] text-[#B84C7B] dark:bg-pink-500/15 dark:text-pink-300"
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
                <button
                  type="submit"
                  className="w-full rounded-full bg-[#EC76AD] py-2.5 text-xs font-semibold text-white"
                >
                  Simpan ke Brankas
                </button>
              </form>

              <div className="space-y-2.5">
                <input
                  type="search"
                  value={vaultQuery}
                  onChange={(e) => setVaultQuery(e.target.value)}
                  placeholder="Cari di Brankas..."
                  className="w-full rounded-full border border-white/80 bg-white/90 px-4 py-2 text-xs outline-none shadow-sm focus:border-[#EC76AD] dark:border-white/10 dark:bg-[#231D2B]/90"
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {(["Semua", ...VAULT_TAGS] as const).map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setVaultFilterTag(tag)}
                        className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                          vaultFilterTag === tag
                            ? "bg-[#2D2A32] text-white dark:bg-white dark:text-[#1D1924]"
                            : "bg-white/80 text-[#6E6775] dark:bg-white/5 dark:text-[#BDB6C7]"
                        }`}
                      >
                        {tag}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowArchivedVault((prev) => !prev)}
                    className="text-[11px] font-semibold text-[#3C86CC] dark:text-sky-300"
                  >
                    {showArchivedVault ? "Lihat aktif" : "Lihat arsip"}
                  </button>
                </div>

                {filteredVault.length === 0 ? (
                  <p className="rounded-3xl border border-dashed border-[#DFCFD8] py-8 text-center text-xs text-[#8D8594] dark:border-white/10">
                    {showArchivedVault
                      ? "Belum ada catatan yang diarsipkan."
                      : "Belum ada catatan di Brankas."}
                  </p>
                ) : (
                  filteredVault.map((item) => (
                    <article
                      key={item.id}
                      className="rounded-3xl border border-white/80 bg-white/90 p-4 shadow-sm dark:border-white/10 dark:bg-[#231D2B]/90"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="rounded-full bg-[#FCEEF5] px-2.5 py-0.5 text-[10px] font-semibold text-[#D85A8B] dark:bg-pink-500/15 dark:text-pink-300">
                            {item.tag}
                          </span>
                          <h3 className="mt-1.5 text-sm font-bold">
                            {item.title}
                          </h3>
                        </div>
                        <span className="text-[11px] text-[#9890A0]">
                          {formatTimeLabel(item.createdAt)}
                        </span>
                      </div>
                      {item.content && (
                        <p className="mt-2 whitespace-pre-wrap break-words text-xs leading-relaxed text-[#5E5766] dark:text-[#CBC4D5]">
                          {item.content}
                        </p>
                      )}
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyVault(item.content || item.title)
                          }
                          className="rounded-full bg-[#E9F3FE] px-3 py-1 text-[11px] font-semibold text-[#3C86CC] dark:bg-sky-500/15 dark:text-sky-300"
                        >
                          Salin
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleArchiveVault(item.id)}
                          className="rounded-full bg-[#F5F2F6] px-3 py-1 text-[11px] font-medium text-[#6E6775] dark:bg-white/5 dark:text-[#BDB6C7]"
                        >
                          {item.archived ? "Pulihkan" : "Arsipkan"}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteVault(item.id)}
                          className="rounded-full bg-[#FDECEF] px-3 py-1 text-[11px] font-medium text-[#C84972] dark:bg-rose-500/15 dark:text-rose-300"
                        >
                          Hapus
                        </button>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === "pengaturan" && (
            <div className="space-y-4">
              <section className="space-y-3 rounded-3xl border border-white/80 bg-white/90 p-5 shadow-sm dark:border-white/10 dark:bg-[#231D2B]/90">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold">Pengaturan</h2>
                  <button
                    type="button"
                    onClick={() => switchTab("dashboard")}
                    className="text-xs font-medium text-[#7B7482] dark:text-[#A9A1B3]"
                  >
                    Kembali
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-2xl bg-[#FAF6FA] px-4 py-3 dark:bg-white/5">
                  <div>
                    <p className="text-sm font-semibold">Mode Gelap</p>
                    <p className="text-xs text-[#7B7482] dark:text-[#A9A1B3]">
                      {theme === "dark" ? "Aktif" : "Mati (Terang)"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleTheme}
                    className="rounded-full bg-[#EC76AD] px-4 py-1.5 text-xs font-semibold text-white"
                  >
                    {theme === "dark" ? "Pakai Terang" : "Pakai Gelap"}
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-2xl bg-[#FAF6FA] px-4 py-3 dark:bg-white/5">
                  <div>
                    <p className="text-sm font-semibold">Suara Tombol</p>
                    <p className="text-xs text-[#7B7482] dark:text-[#A9A1B3]">
                      Efek klik lembut saat pindah tab
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleSound}
                    className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
                      soundEnabled
                        ? "bg-[#65AEF2] text-white"
                        : "bg-[#E9E4EC] text-[#6E6775] dark:bg-white/10 dark:text-[#BDB6C7]"
                    }`}
                  >
                    {soundEnabled ? "Aktif" : "Mati"}
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-2xl bg-[#FAF6FA] px-4 py-3 dark:bg-white/5">
                  <div>
                    <p className="text-sm font-semibold">Notifikasi Browser</p>
                    <p className="text-xs text-[#7B7482] dark:text-[#A9A1B3]">
                      Status: {notifPermission}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleRequestNotification}
                    className="rounded-full bg-[#E9F3FE] px-4 py-1.5 text-xs font-semibold text-[#3C86CC] dark:bg-sky-500/15 dark:text-sky-300"
                  >
                    Izinkan
                  </button>
                </div>
              </section>

              <section className="space-y-3 rounded-3xl border border-white/80 bg-white/90 p-5 shadow-sm dark:border-white/10 dark:bg-[#231D2B]/90">
                <h3 className="text-base font-bold">Nada Alarm Kustom</h3>
                <p className="text-xs text-[#7B7482] dark:text-[#A9A1B3]">
                  Rekam suara langsung atau unggah audio singkat (maks. 1,5 MB).
                </p>
                <input
                  value={soundNameDraft}
                  onChange={(e) => setSoundNameDraft(e.target.value)}
                  placeholder="Nama nada (opsional)"
                  className="w-full rounded-2xl border border-[#EEDEE7] bg-white px-3.5 py-2 text-sm outline-none focus:border-[#EC76AD] dark:border-white/10 dark:bg-[#191520]"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={
                      isRecording ? handleStopRecording : handleStartRecording
                    }
                    className={`rounded-full px-4 py-2 text-xs font-semibold text-white ${
                      isRecording ? "bg-rose-500" : "bg-[#EC76AD]"
                    }`}
                  >
                    {isRecording ? "Stop Rekam" : "Rekam Suara"}
                  </button>
                  <label className="cursor-pointer rounded-full bg-[#E9F3FE] px-4 py-2 text-xs font-semibold text-[#3C86CC] dark:bg-sky-500/15 dark:text-sky-300">
                    Upload Audio
                    <input
                      type="file"
                      accept="audio/*"
                      onChange={handleUploadAudio}
                      className="hidden"
                    />
                  </label>
                </div>

                {customSounds.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {customSounds.map((snd) => (
                      <div
                        key={snd.id}
                        className="flex items-center justify-between gap-2 rounded-2xl bg-[#FAF6FA] px-3.5 py-2.5 dark:bg-white/5"
                      >
                        <span className="truncate text-xs font-semibold">
                          {snd.name}
                        </span>
                        <div className="flex shrink-0 gap-2">
                          <button
                            type="button"
                            onClick={() => playSoundById(snd.id)}
                            className="rounded-full bg-[#E9F3FE] px-3 py-1 text-[11px] font-semibold text-[#3C86CC] dark:bg-sky-500/15 dark:text-sky-300"
                          >
                            Putar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomSound(snd.id)}
                            className="text-[11px] text-[#8D8594] hover:text-rose-500"
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </main>
      </div>

      <nav
        aria-label="Navigasi utama"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#EEDEE7]/80 bg-white/95 backdrop-blur-md dark:border-white/10 dark:bg-[#191520]/95 lg:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1 px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
          {MOBILE_TABS.map((tab) => {
            const active = isMobileTabActive(tab.id);
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchTab(tab.id)}
                className={`flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-2xl px-2 py-1.5 text-[11px] transition-colors ${
                  active
                    ? "bg-[#FCEEF5] font-semibold text-[#D85A8B] dark:bg-pink-500/15 dark:text-pink-300"
                    : "font-normal text-[#7A727B] hover:bg-[#F7F3F6] dark:text-[#A9A1AF] dark:hover:bg-white/5"
                }`}
              >
                <NavIcon id={tab.id} active={active} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {activeAlarm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xs rounded-3xl bg-white p-6 text-center shadow-xl dark:bg-[#231D2B]">
            <p className="text-xs font-semibold text-[#D85A8B] dark:text-pink-300">
              {activeAlarm.isTest
                ? "Simulasi Tes Alarm"
                : activeAlarm.isEarly
                  ? "Peringatan 5 menit lagi"
                  : "Waktunya Alarm!"}
            </p>
            <p className="mt-2 text-3xl font-bold">{activeAlarm.time}</p>
            <p className="mt-1 text-sm text-[#5E5766] dark:text-[#CBC4D5]">
              {activeAlarm.title}
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleSnoozeAlarm}
                className="w-full rounded-full bg-[#E9F3FE] py-2.5 text-xs font-semibold text-[#3C86CC] dark:bg-sky-500/15 dark:text-sky-300"
              >
                Tunda 5 Menit
              </button>
              <button
                type="button"
                onClick={handleDismissAlarm}
                className="w-full rounded-full bg-[#EC76AD] py-2.5 text-xs font-semibold text-white"
              >
                Matikan
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed top-4 left-1/2 z-50 -translate-x-1/2 rounded-full bg-[#2D2A32] px-4 py-2 text-xs font-medium text-white shadow-lg dark:bg-white dark:text-[#1D1924]">
          {toast}
        </div>
      )}
    </div>
  );
}