export interface ContextFocus {
  text: string;
  updatedAt: string | null;
}

export interface MemoryItem {
  id: string;
  text: string;
  done: boolean;
  createdAt: number;
}

export type VaultTag = "Resep" | "Modul" | "Link" | "Penting";

export interface VaultItem {
  id: string;
  title: string;
  content: string;
  tag: VaultTag;
  archived: boolean;
  createdAt: number;
}

export interface DailyTarget {
  dateKey: string;
  text: string;
  done: boolean;
  lowEnergy: boolean;
}

export type SituationKey = "Keluar Rumah" | "Mau Tidur" | "Berangkat";

export interface ChecklistItem {
  id: string;
  label: string;
  checked: boolean;
}

export type SituationChecklists = Record<SituationKey, ChecklistItem[]>;