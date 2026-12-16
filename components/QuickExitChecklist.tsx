"use client";

import { FormEvent, useState } from "react";
import { SituationChecklists, SituationKey } from "@/types/catet";

interface QuickExitChecklistProps {
  data: SituationChecklists;
  onToggleItem: (situation: SituationKey, id: string) => void;
  onResetSituation: (situation: SituationKey) => void;
  onAddItem: (situation: SituationKey, label: string) => void;
  onDeleteItem: (situation: SituationKey, id: string) => void;
}

const SITUATIONS: SituationKey[] = ["Keluar Rumah", "Mau Tidur", "Berangkat"];

export default function QuickExitChecklist({
  data,
  onToggleItem,
  onResetSituation,
  onAddItem,
  onDeleteItem,
}: QuickExitChecklistProps) {
  const [activeTab, setActiveTab] = useState<SituationKey>("Keluar Rumah");
  const [newLabel, setNewLabel] = useState("");

  const currentList = data[activeTab] ?? [];
  const checkedCount = currentList.filter((item) => item.checked).length;
  const totalCount = currentList.length;
  const isAllSafe = totalCount > 0 && checkedCount === totalCount;

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newLabel.trim();
    if (!trimmed) return;
    onAddItem(activeTab, trimmed);
    setNewLabel("");
  };

  return (
    <section
      aria-label="Cek kilat sebelum cabut"
      className="animate-soft-enter rounded-3xl border border-[#C8E3FA] bg-white p-4 shadow-sm"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-semibold text-[#2A3142]">
            Cek Kilat Sebelum Cabut
          </h2>
          <p className="text-xs text-[#606B85]">
            Biar gak balik lagi gara-gara barang ketinggalan
          </p>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
            isAllSafe
              ? "animate-pop-check bg-[#CFE7FA] text-[#224A70]"
              : "bg-[#FDE4EC] text-[#8E3556]"
          }`}
        >
          {checkedCount}/{totalCount} aman
        </span>
      </div>

      <div className="mb-3 grid grid-cols-3 gap-1.5 rounded-2xl bg-[#F3F8FD] p-1">
        {SITUATIONS.map((situation) => {
          const active = activeTab === situation;
          return (
            <button
              key={situation}
              type="button"
              onClick={() => setActiveTab(situation)}
              className={`min-h-[38px] rounded-xl px-2 py-1.5 text-xs font-semibold transition active:scale-95 ${
                active
                  ? "bg-white text-[#2A3142] shadow-xs ring-1 ring-[#CFE7FA]"
                  : "text-[#63708A] hover:text-[#2A3142]"
              }`}
            >
              {situation}
            </button>
          );
        })}
      </div>

      <ul className="space-y-2">
        {currentList.map((item) => (
          <li
            key={item.id}
            className={`flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 transition-all ${
              item.checked
                ? "border-[#CFE7FA] bg-[#EFF7FE]"
                : "border-[#EFE6EB] bg-[#FFFDFB]"
            }`}
          >
            <button
              type="button"
              onClick={() => onToggleItem(activeTab, item.id)}
              aria-label={`Cek ${item.label}`}
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition active:scale-90 ${
                item.checked
                  ? "animate-pop-check border-[#7EC1F3] bg-[#B8DCFA] text-[#2A3142]"
                  : "border-[#C7B8C2] bg-white hover:border-[#F2A6C0]"
              }`}
            >
              {item.checked && (
                <svg
                  viewBox="0 0 16 16"
                  className="h-3.5 w-3.5 fill-none stroke-current stroke-[2.5]"
                >
                  <path
                    d="M3.5 8.5L6.5 11.5L12.5 4.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </button>

            <span
              onClick={() => onToggleItem(activeTab, item.id)}
              className={`flex-1 cursor-pointer select-none text-sm transition ${
                item.checked
                  ? "font-semibold text-[#2A537A]"
                  : "font-medium text-[#3B2D38]"
              }`}
            >
              {item.label}
            </span>

            <button
              type="button"
              onClick={() => onDeleteItem(activeTab, item.id)}
              aria-label={`Hapus ${item.label}`}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#9B8D96] transition hover:bg-[#FDE4EC] hover:text-[#B43B64]"
            >
              <svg
                viewBox="0 0 20 20"
                className="h-3.5 w-3.5 fill-none stroke-current stroke-[1.8]"
              >
                <path
                  d="M6 6l8 8M14 6l-8 8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </li>
        ))}
      </ul>

      <form onSubmit={handleAdd} className="mt-3 flex gap-2">
        <input
          type="text"
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          placeholder={`Tambah ceklis ${activeTab.toLowerCase()}...`}
          className="min-h-[40px] flex-1 rounded-xl border border-[#E5DCE2] bg-[#FFFDFB] px-3 text-xs text-[#2A3142] placeholder-[#8E828B] outline-none focus:border-[#9CCBF4] focus:ring-2 focus:ring-[#E3F1FC]"
        />
        <button
          type="submit"
          disabled={!newLabel.trim()}
          className="min-h-[40px] rounded-xl bg-[#E3F1FC] px-3.5 text-xs font-bold text-[#2A3142] transition hover:bg-[#CFE7FA] active:scale-95 disabled:opacity-45"
        >
          Tambah
        </button>
      </form>

      <div className="mt-3 flex justify-end">
        <button
          type="button"
          onClick={() => onResetSituation(activeTab)}
          disabled={checkedCount === 0}
          className="min-h-[36px] rounded-xl border border-[#F5C6D6] bg-[#FFF5F8] px-3 py-1.5 text-xs font-semibold text-[#9E375B] transition hover:bg-[#FDE4EC] active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Reset Semua ({activeTab})
        </button>
      </div>
    </section>
  );
}