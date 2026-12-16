export interface ContextFocus {
  text: string;
  updatedAt: string | null;
}

export interface MemoryItem {
  id: string;
  text: string;
  spot?: string;
  done: boolean;
  createdAt: string;
}

export interface DailyTarget {
  dateKey: string;
  text: string;
  done: boolean;
  lowEnergy: boolean;
}

export interface ChecklistItem {
  id: string;
  label: string;
  checked: boolean;
}

export type SituationKey = "Keluar Rumah" | "Mau Tidur" | "Berangkat";

export type SituationChecklists = Record<SituationKey, ChecklistItem[]>;

export type VaultTag = "Penting" | "Resep" | "Modul" | "Link";

export interface VaultItem {
  id: string;
  title: string;
  content: string;
  tag: VaultTag;
  archived: boolean;
  createdAt: string;
}

export type BuiltinRingtone = "pastel" | "calm" | "warm";
export type RingtoneId = string; // "pastel" | "calm" | "warm" | "custom:<id>"

export interface CustomAlarmAudio {
  id: string;
  name: string;
  sourceType: "recorded" | "uploaded";
  audioDataUrl: string;
  createdAt: string;
}

export interface SinggahLog {
  id: string;
  place: string;
  note: string;
  coords?: { lat: number; lng: number };
  visitedAt: string;
}

export interface DepartureReminder {
  id: string;
  label: string;
  time: string;
  situation: SituationKey;
  enabled: boolean;
  lastTriggeredDate: string | null;
  days: number[];
  preAlertMinutes: number;
  lastPreAlertDate: string | null;
  ringtone: RingtoneId;
  note: string;
  strictCheck: boolean;
  voiceAlert: boolean;
  snoozeTargetTime: string | null;
}

export function normalizeReminder(
  raw: Partial<DepartureReminder>
): DepartureReminder {
  return {
    id: raw.id ?? `${Date.now()}`,
    label: raw.label ?? "Pengingat Berangkat",
    time: raw.time ?? "07:15",
    situation: raw.situation ?? "Berangkat",
    enabled: raw.enabled ?? true,
    lastTriggeredDate: raw.lastTriggeredDate ?? null,
    days: Array.isArray(raw.days) ? raw.days : [],
    preAlertMinutes:
      typeof raw.preAlertMinutes === "number" ? raw.preAlertMinutes : 0,
    lastPreAlertDate: raw.lastPreAlertDate ?? null,
    ringtone: raw.ringtone ?? "pastel",
    note: raw.note ?? "",
    strictCheck: raw.strictCheck ?? true,
    voiceAlert: raw.voiceAlert ?? false,
    snoozeTargetTime: raw.snoozeTargetTime ?? null,
  };
}

export const DEFAULT_SPOTS: string[] = [
  "Kamar",
  "Meja",
  "Tas",
  "Rak Sepatu",
  "Dapur",
];

export const DEFAULT_CHECKLISTS: SituationChecklists = {
  "Keluar Rumah": [
    { id: "kr-1", label: "Kunci motor & kunci rumah", checked: false },
    { id: "kr-2", label: "Dompet, KTP & KTM", checked: false },
    { id: "kr-3", label: "HP & charger / powerbank", checked: false },
    { id: "kr-4", label: "Helm & jas hujan", checked: false },
  ],
  "Mau Tidur": [
    { id: "mt-1", label: "Kunci pintu & gerbang", checked: false },
    { id: "mt-2", label: "Colok charger HP", checked: false },
    { id: "mt-3", label: "Matikan kompor & lampu luar", checked: false },
  ],
  Berangkat: [
    { id: "br-1", label: "Laptop & charger", checked: false },
    { id: "br-2", label: "KTM & kartu akses", checked: false },
    { id: "br-3", label: "Botol minum & jas hujan", checked: false },
  ],
};

export const DEFAULT_REMINDERS: DepartureReminder[] = [
  {
    id: "rem-1",
    label: "Berangkat Kuliah / Kampus",
    time: "07:15",
    situation: "Berangkat",
    enabled: true,
    lastTriggeredDate: null,
    days: [1, 2, 3, 4, 5],
    preAlertMinutes: 10,
    lastPreAlertDate: null,
    ringtone: "pastel",
    note: "",
    strictCheck: true,
    voiceAlert: false,
    snoozeTargetTime: null,
  },
  {
    id: "rem-2",
    label: "Cabut Keluar Sore",
    time: "16:00",
    situation: "Keluar Rumah",
    enabled: false,
    lastTriggeredDate: null,
    days: [],
    preAlertMinutes: 0,
    lastPreAlertDate: null,
    ringtone: "calm",
    note: "",
    strictCheck: true,
    voiceAlert: false,
    snoozeTargetTime: null,
  },
];