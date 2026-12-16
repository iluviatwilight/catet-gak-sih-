"use client";

import PageHeader from "@/components/PageHeader";
import QuickExitChecklist from "@/components/QuickExitChecklist";
import ReminderPanel from "@/components/ReminderPanel";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import {
  DEFAULT_CHECKLISTS,
  SituationChecklists,
  SituationKey,
} from "@/types/catet";

function createId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function CeklisPage() {
  const [checklists, setChecklists] = useLocalStorage<SituationChecklists>(
    "catet:quick-checklist:v1",
    DEFAULT_CHECKLISTS
  );

  const handleToggleItem = (situation: SituationKey, id: string) => {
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

  const handleAddItem = (situation: SituationKey, label: string) => {
    setChecklists((prev) => ({
      ...prev,
      [situation]: [
        ...prev[situation],
        { id: createId(), label, checked: false },
      ],
    }));
  };

  const handleDeleteItem = (situation: SituationKey, id: string) => {
    setChecklists((prev) => ({
      ...prev,
      [situation]: prev[situation].filter((item) => item.id !== id),
    }));
  };

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-24 pt-5 lg:px-7 lg:pb-10 lg:pt-6">
      <PageHeader
        title="Cek Kilat & Alarm Berangkat"
        subtitle="Pasang alarm jam cabut dan pastikan barang bawaan aman"
      />

      <div className="space-y-5">
        <ReminderPanel />

        <QuickExitChecklist
          data={checklists}
          onToggleItem={handleToggleItem}
          onResetSituation={handleResetSituation}
          onAddItem={handleAddItem}
          onDeleteItem={handleDeleteItem}
        />
      </div>
    </main>
  );
}