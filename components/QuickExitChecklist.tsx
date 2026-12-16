"use client";

import { FormEvent, useState } from "react";
import { triggerPopup } from "@/lib/feedback";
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
    triggerPopup({
      title: "Ceklis Ditambahkan!",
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
        title: `Semua Aman (${activeTab})!`,
        message: "Semua barang sudah dicek. Kamu siap cabut!",
        tone: "celebrate",
        celebrate: true,
      });
    } else if (!targetItem.checked) {
      triggerPopup({
        title: "Barang Aman!",
        message: `${targetItem.label} sudah dicek.`,
        tone: "blue",
      });
    }
  };

  return (
    <section
      aria-label="Cek kilat sebelum cabut"
      className="animate-soft-enter rounded-[26px] border-2 border-[#B9DCF8] bg-white p-4 shadow-[0_8px_24px_rgba(92,164,234,0.12)]"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold text-[#2A3142]">
            Cek Kilat Sebelum Cabut
          </h2>
          <p className="text-xs text-[#606B85]">
            Biar gak balik lagi gara-gara barang ketinggalan
          </p>
        </div>

        <span
          className={`rounded-full px-3 py-1 text-xs font-bold transition-colors ${
            isAllSafe
              ? "animate-pop-check bg-[#5CA4EA] text-white"
              : "bg-[#FDE4EC] text-[#B82E62]"
          }`}
        >
          {checkedCount}/{totalCount} aman
        </span>
      </div>

      <div className="mb-3 grid grid-cols-3 gap-1.5 rounded-2xl bg-[#EEF6FD] p-1.5">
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
                  : "text-[#58657E] hover:text-[#2A3142]"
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
            className={`flex items-center gap-2.5 rounded-2xl border-2 px-3 py-2.5 transition-all ${
              item.checked
                ? "border-[#9CCBF4] bg-[#EDF6FF]"
                : "border-[#FAD6E3] bg-[#FFF8FB]"
            }`}
          >
            <button
              type="button"
              data-sound="check"
              onClick={() => handleCheckClick(item.id)}
              aria-label={`Cek ${item.label}`}
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 transition ${
                item.checked
                  ? "animate-pop-check border-[#5CA4EA] bg-[#5CA4EA] text-white"
                  : "border-[#F29EC0] bg-white hover:border-[#EC4899]"
              }`}
            >
              {item.checked && (
                <svg
                  viewBox="0 0 16 16"
                  className="h-3.5 w-3.5 fill-none stroke-current stroke-[2.8]"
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
              onClick={() => handleCheckClick(item.id)}
              className={`flex-1 cursor-pointer select-none text-sm transition ${
                item.checked
                  ? "font-bold text-[#22517D]"
                  : "font-semibold text-[#3B2D38]"
              }`}
            >
              {item.label}
            </span>

            <button
              type="button"
              data-sound="delete"
              onClick={() => onDeleteItem(activeTab, item.id)}
              aria-label={`Hapus ${item.label}`}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#9B8D96] transition hover:bg-[#FDE4EC] hover:text-[#BE185D]"
            >
              <svg
                viewBox="0 0 20 20"
                className="h-3.5 w-3.5 fill-none stroke-current stroke-[2]"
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
          className="min-h-[40px] flex-1 rounded-xl border-2 border-[#DCEBF9] bg-[#F7FBFF] px-3 text-xs font-medium text-[#2A3142] placeholder-[#8E828B] outline-none focus:border-[#5CA4EA] focus:bg-white"
        />
        <button
          type="submit"
          data-sound="save"
          disabled={!newLabel.trim()}
          className="min-h-[40px] rounded-xl bg-[#5CA4EA] px-3.5 text-xs font-bold text-white transition hover:bg-[#4692DF] disabled:opacity-45"
        >
          Tambah
        </button>
      </form>

      <div className="mt-3 flex justify-end">
        <button
          type="button"
          data-sound="delete"
          onClick={() => {
            onResetSituation(activeTab);
            triggerPopup({
              title: "Ceklis Direset",
              message: `Daftar ${activeTab} siap dipakai lagi dari awal.`,
              tone: "pink",
            });
          }}
          disabled={checkedCount === 0}
          className="min-h-[36px] rounded-xl border border-[#F5B5CC] bg-[#FFF0F6] px-3.5 py-1.5 text-xs font-bold text-[#B82E62] transition hover:bg-[#FDE4EC] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Reset Semua ({activeTab})
        </button>
      </div>
    </section>
  );
}