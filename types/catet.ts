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

export const DEFAULT_CHECKLISTS: SituationChecklists = {
  "Keluar Rumah": [
    { id: "kr-1", label: "Kunci motor & kunci rumah", checked: false },
    { id: "kr-2", label: "Dompet, KTP & KTM", checked: false },
    { id: "kr-3", label: "HP & charger / powerbank", checked: false },
    { id: "kr-4", label: "Helm & jas hujan", checked: false },
  ],
  "Mau Tidur": [
    { id: "mt-1", label: "Kunci pintu & pagar", checked: false },
    { id: "mt-2", label: "Colok charger HP", checked: false },
    { id: "mt-3", label: "Setel alarm besok pagi", checked: false },
    { id: "mt-4", label: "Matikan lampu utama", checked: false },
  ],
  Berangkat: [
    { id: "br-1", label: "Laptop & charger masuk tas", checked: false },
    { id: "br-2", label: "Botol minum", checked: false },
    { id: "br-3", label: "STNK & kartu parkir", checked: false },
    { id: "br-4", label: "Kunci motor cadangan", checked: false },
  ],
};