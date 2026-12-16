"use client";

import { FormEvent, useEffect, useState } from "react";
import PageHeader from "@/components/PageHeader";
import ReminderPanel from "@/components/ReminderPanel";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { triggerPopup } from "@/lib/feedback";
import {
  DEFAULT_CHECKLISTS,
  SituationChecklists,
  SituationKey,
} from "@/types/catet";

const SITUATIONS: SituationKey[] = ["Keluar Rumah", "Berangkat", "Mau Tidur"];

export default function CeklisPage() {
  const [checklists, setChecklists] = useLocalStorage<SituationChecklists>(
    "catet:quick-checklist:v1",
    DEFAULT_CHECKLISTS
  );
  const [activeTab, setActiveTab] = useState<SituationKey>("Keluar Rumah");
  const [newItemLabel, setNewItemLabel] = useState("");

  useEffect(() => {
    const syncChecklists = () => {
      try {
        const raw = window.localStorage.getItem("catet:quick-checklist:v1");
        if (raw) setChecklists(JSON.parse(raw));
      } catch {
        // Abaikan
      }
    };
    window.addEventListener("catet:checklists-updated", syncChecklists);
    return () =>
      window.removeEventListener("catet:checklists-updated", syncChecklists);
  }, [setChecklists]);

  const currentItems = checklists[activeTab] ?? [];
  const checkedCount = currentItems.filter((i) => i.checked).length;

  const toggleItem = (id: string) => {
    const target = currentItems.find((i) => i.id === id);
    const nextChecked = currentItems.filter((i) =>
      i.id === id ? !i.checked : i.checked
    ).length;

    setChecklists((prev) => ({
      ...prev,
      [activeTab]: prev[activeTab].map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      ),
    }));

    if (
      target &&
      !target.checked &&
      nextChecked === currentItems.length &&
      currentItems.length > 0
    ) {
      triggerPopup({
        title: `Ceklis ${activeTab} aman`,
        tone: "celebrate",
        celebrate: true,
      });
    }
  };

  const handleAddItem = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = newItemLabel.trim();
    if (!cleaned) return;
    setChecklists((prev) => ({
      ...prev,
      [activeTab]: [
        ...prev[activeTab],
        { id: `${Date.now()}`, label: cleaned, checked: false },
      ],
    }));
    setNewItemLabel("");
  };

  const handleDeleteItem = (id: string) => {
    setChecklists((prev) => ({
      ...prev,
      [activeTab]: prev[activeTab].filter((item) => item.id !== id),
    }));
  };

  const handleResetTab = () => {
    setChecklists((prev) => ({
      ...prev,
      [activeTab]: prev[activeTab].map((item) => ({ ...item, checked: false })),
    }));
    triggerPopup({
      title: `Ceklis ${activeTab} di-reset`,
      tone: "blue",
    });
  };

  return (
    <main className="mx-auto w-full max-w-3xl px-5 pb-24 pt-6 lg:px-8 lg:pb-12 lg:pt-7">
      <PageHeader
        title="Ceklis & pengingat"
        subtitle="Pastikan barang penting kebawa dan pasang alarm berangkat"
      />

      <div className="space-y-6">
        <section className="rounded-[28px] border-2 border-[#9CCBF4] bg-white p-5 shadow-[0_8px_24px_rgba(92,164,234,0.1)] dark:border-[#2B3D56] dark:bg-[#1E2132]">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {SITUATIONS.map((sit) => (
                <button
                  key={sit}
                  type="button"
                  onClick={() => setActiveTab(sit)}
                  className={`min-h-[36px] rounded-full px-3.5 text-xs font-bold transition ${
                    activeTab === sit
                      ? "bg-[#5CA4EA] text-white"
                      : "bg-[#EEF7FF] text-[#245482] dark:bg-[#233147] dark:text-[#BAE0FF]"
                  }`}
                >
                  {sit}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-[#245482] dark:text-[#9CCBF4]">
                {checkedCount}/{currentItems.length} aman
              </span>
              {checkedCount > 0 && (
                <button
                  type="button"
                  onClick={handleResetTab}
                  className="rounded-full bg-[#FDE4EC] px-2.5 py-1 text-[11px] font-bold text-[#B82E62] dark:bg-[#342336] dark:text-[#FF9EC2]"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            {currentItems.map((item) => (
              <div
                key={item.id}
                className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 transition ${
                  item.checked
                    ? "border-[#9CCBF4] bg-[#EDF6FF] text-[#22517D] dark:border-[#2E4460] dark:bg-[#223047] dark:text-[#BAE0FF]"
                    : "border-[#FAD2E1] bg-[#FFF7FA] text-[#2A3142] dark:border-[#3D2B3E] dark:bg-[#26293D] dark:text-[#F4EFF6]"
                }`}
              >
                <button
                  type="button"
                  data-sound="check"
                  onClick={() => toggleItem(item.id)}
                  className="flex flex-1 items-center gap-3 text-left"
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 text-xs font-bold ${
                      item.checked
                        ? "border-[#5CA4EA] bg-[#5CA4EA] text-white"
                        : "border-[#F29EC0] bg-white dark:bg-[#1A1D2B]"
                    }`}
                  >
                    {item.checked ? "✓" : ""}
                  </span>
                  <span
                    className={`text-xs font-bold ${
                      item.checked ? "line-through opacity-75" : ""
                    }`}
                  >
                    {item.label}
                  </span>
                </button>

                <button
                  type="button"
                  data-sound="delete"
                  onClick={() => handleDeleteItem(item.id)}
                  aria-label={`Hapus ${item.label}`}
                  className="px-1.5 text-xs font-bold text-[#8E7D87] hover:text-[#BE185D]"
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddItem} className="mt-4 flex gap-2">
            <input
              type="text"
              value={newItemLabel}
              onChange={(e) => setNewItemLabel(e.target.value)}
              placeholder={`Tambah barang untuk ${activeTab}...`}
              className="min-h-[40px] flex-1 rounded-2xl border border-[#B9DCF8] bg-[#F7FBFF] px-3.5 text-xs font-medium text-[#2A3142] outline-none focus:border-[#5CA4EA] dark:border-[#375070] dark:bg-[#1A1D2B] dark:text-white"
            />
            <button
              type="submit"
              data-sound="save"
              disabled={!newItemLabel.trim()}
              className="min-h-[40px] rounded-2xl bg-[#5CA4EA] px-4 text-xs font-bold text-white disabled:opacity-45"
            >
              + Item
            </button>
          </form>
        </section>

        <ReminderPanel />
      </div>
    </main>
  );
}