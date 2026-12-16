"use client";

import AntiSinkVault from "@/components/AntiSinkVault";
import ContextAnchor from "@/components/ContextAnchor";
import DailyChillTarget, {
  getLocalTodayKey,
} from "@/components/DailyChillTarget";
import MemoryDrop from "@/components/MemoryDrop";
import QuickExitChecklist from "@/components/QuickExitChecklist";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import {
  ContextFocus,
  DailyTarget,
  MemoryItem,
  SituationChecklists,
  SituationKey,
  VaultItem,
  VaultTag,
} from "@/types/catet";

const INITIAL_CONTEXT: ContextFocus = {
  text: "",
  updatedAt: null,
};

const INITIAL_DAILY_TARGET: DailyTarget = {
  dateKey: "1970-01-01",
  text: "",
  done: false,
  lowEnergy: false,
};

const INITIAL_CHECKLISTS: SituationChecklists = {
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

function createId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function HomePage() {
  const [contextFocus, setContextFocus, contextReady] =
    useLocalStorage<ContextFocus>("catet:context-focus:v1", INITIAL_CONTEXT);

  const [memories, setMemories, memoriesReady] = useLocalStorage<MemoryItem[]>(
    "catet:memory-drop:v1",
    []
  );

  const [dailyTarget, setDailyTarget, targetReady] =
    useLocalStorage<DailyTarget>(
      "catet:daily-target:v1",
      INITIAL_DAILY_TARGET
    );

  const [checklists, setChecklists, checklistsReady] =
    useLocalStorage<SituationChecklists>(
      "catet:quick-checklist:v1",
      INITIAL_CHECKLISTS
    );

  const [vaultItems, setVaultItems, vaultReady] = useLocalStorage<VaultItem[]>(
    "catet:anti-sink-vault:v1",
    []
  );

  const isHydrated =
    contextReady &&
    memoriesReady &&
    targetReady &&
    checklistsReady &&
    vaultReady;

  const handleAddMemory = (text: string) => {
    const newItem: MemoryItem = {
      id: createId(),
      text,
      done: false,
      createdAt: Date.now(),
    };
    setMemories((prev) => [newItem, ...prev]);
  };

  const handleToggleMemory = (id: string) => {
    setMemories((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, done: !item.done } : item
      )
    );
  };

  const handleDeleteMemory = (id: string) => {
    setMemories((prev) => prev.filter((item) => item.id !== id));
  };

  const handleToggleChecklistItem = (situation: SituationKey, id: string) => {
    setChecklists((prev) => ({
      ...prev,
      [situation]: prev[situation].map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      ),
    }));
  };

  const handleResetSituation = (situation: SituationKey) => {
    setChecklists((prev) => ({
      ...prev,
      [situation]: prev[situation].map((item) => ({
        ...item,
        checked: false,
      })),
    }));
  };

  const handleAddChecklistItem = (situation: SituationKey, label: string) => {
    setChecklists((prev) => ({
      ...prev,
      [situation]: [
        ...prev[situation],
        { id: createId(), label, checked: false },
      ],
    }));
  };

  const handleDeleteChecklistItem = (situation: SituationKey, id: string) => {
    setChecklists((prev) => ({
      ...prev,
      [situation]: prev[situation].filter((item) => item.id !== id),
    }));
  };

  const handleAddVaultItem = (payload: {
    title: string;
    content: string;
    tag: VaultTag;
  }) => {
    const newItem: VaultItem = {
      id: createId(),
      title: payload.title,
      content: payload.content,
      tag: payload.tag,
      archived: false,
      createdAt: Date.now(),
    };
    setVaultItems((prev) => [newItem, ...prev]);
  };

  const handleToggleArchiveVault = (id: string) => {
    setVaultItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, archived: !item.archived } : item
      )
    );
  };

  const handleDeleteVault = (id: string) => {
    setVaultItems((prev) => prev.filter((item) => item.id !== id));
  };

  const todayFormatted = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
  });

  return (
    <main className="mx-auto min-h-dvh w-full max-w-md px-4 pb-12 pt-6">
      <header className="mb-5 flex items-center justify-between gap-3 px-1">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#2A3142]">
            catet gak sih<span className="text-[#E66C96]">?</span>
          </h1>
          <p className="text-xs font-medium text-[#636E88]">
            {isHydrated ? todayFormatted : "Menyiapkan catatanmu..."}
          </p>
        </div>

        <span className="rounded-full border border-[#F5C6D6] bg-white/85 px-3 py-1 text-[11px] font-semibold text-[#7A445A] shadow-2xs">
          Tersimpan di HP
        </span>
      </header>

      <div
        className={`space-y-4 transition-opacity duration-300 ${
          isHydrated ? "opacity-100" : "opacity-80"
        }`}
      >
        <ContextAnchor value={contextFocus} onChange={setContextFocus} />

        <MemoryDrop
          items={memories}
          onAdd={handleAddMemory}
          onToggle={handleToggleMemory}
          onDelete={handleDeleteMemory}
        />

        <DailyChillTarget
          value={
            dailyTarget.dateKey === "1970-01-01"
              ? { ...dailyTarget, dateKey: getLocalTodayKey() }
              : dailyTarget
          }
          onChange={setDailyTarget}
        />

        <QuickExitChecklist
          data={checklists}
          onToggleItem={handleToggleChecklistItem}
          onResetSituation={handleResetSituation}
          onAddItem={handleAddChecklistItem}
          onDeleteItem={handleDeleteChecklistItem}
        />

        <AntiSinkVault
          items={vaultItems}
          onAdd={handleAddVaultItem}
          onToggleArchive={handleToggleArchiveVault}
          onDelete={handleDeleteVault}
        />
      </div>
    </main>
  );
}