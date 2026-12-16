"use client";

import { FormEvent, useState } from "react";
import { triggerPopup } from "@/lib/feedback";
import { MemoryItem } from "@/types/catet";

interface MemoryDropProps {
  items: MemoryItem[];
  onAdd: (text: string) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function MemoryDrop({
  items,
  onAdd,
  onToggle,
  onDelete,
}: MemoryDropProps) {
  const [text, setText] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = text.trim();
    if (!cleaned) return;
    onAdd(cleaned);
    setText("");
    triggerPopup({
      title: "Ingatan dititipkan",
      message: cleaned,
      tone: "pink",
    });
  };

  const activeItems = items.filter((item) => !item.done);
  const doneItems = items.filter((item) => item.done);

  return (
    <section className="rounded-[26px] border-2 border-[#F8BBD0] bg-white p-5 shadow-[0_8px_24px_rgba(244,114,182,0.08)] dark:border-[#3D2B3E] dark:bg-[#1E2132]">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Misal: Kunci cadangan ditaruh di laci meja"
          className="min-h-[44px] flex-1 rounded-2xl border-2 border-[#F5D0DF] bg-[#FFF8FB] px-3.5 text-sm font-medium text-[#2A3142] outline-none focus:border-[#EC4899] dark:border-[#4A354E] dark:bg-[#1A1D2B] dark:text-white"
        />
        <button
          type="submit"
          data-sound="save"
          disabled={!text.trim()}
          className="min-h-[44px] shrink-0 rounded-2xl bg-gradient-to-r from-[#FF8FB7] to-[#EC4899] px-4 text-xs font-bold text-white disabled:opacity-45"
        >
          Titip
        </button>
      </form>

      <div className="mt-4 space-y-2">
        {activeItems.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#F3C6D7] bg-[#FFF9FC] p-4 text-center text-xs text-[#7A6271] dark:border-[#3D2B3E] dark:bg-[#25283C] dark:text-[#B5A9BA]">
            Belum ada titipan aktif. Pilih spot di atas lalu catat posisi
            barangmu.
          </p>
        ) : (
          activeItems.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2.5 rounded-2xl border border-[#FAD2E1] bg-[#FFF7FA] px-3.5 py-2.5 dark:border-[#3D2B3E] dark:bg-[#25283C]"
            >
              <button
                type="button"
                data-sound="check"
                onClick={() => onToggle(item.id)}
                aria-label="Tandai ketemu"
                className="h-5 w-5 shrink-0 rounded-full border-2 border-[#EC4899] bg-white dark:bg-[#1A1D2B]"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-[#2A3142] dark:text-[#F4EFF6]">
                  {item.text}
                </p>
              </div>
              {item.spot && (
                <span className="shrink-0 rounded-full bg-[#DCEEFF] px-2.5 py-0.5 text-[10px] font-bold text-[#245482] dark:bg-[#243652] dark:text-[#9CCBF4]">
                  {item.spot}
                </span>
              )}
              <button
                type="button"
                data-sound="delete"
                onClick={() => onDelete(item.id)}
                aria-label="Hapus ingatan"
                className="px-1 text-xs font-bold text-[#8E7D87] hover:text-[#BE185D]"
              >
                ×
              </button>
            </div>
          ))
        )}
      </div>

      {doneItems.length > 0 && (
        <div className="mt-5 border-t border-[#F3DCE6] pt-3.5 dark:border-[#3D2B3E]">
          <p className="mb-2 text-[11px] font-bold text-[#7A6271] dark:text-[#B5A9BA]">
            Sudah beres ({doneItems.length})
          </p>
          <div className="space-y-1.5">
            {doneItems.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF6F8] px-3 py-2 text-xs text-[#7A6271] dark:bg-[#1A1D2B] dark:text-[#9B8FA3]"
              >
                <button
                  type="button"
                  data-sound="check"
                  onClick={() => onToggle(item.id)}
                  className="flex flex-1 items-center gap-2 text-left"
                >
                  <span className="font-bold text-[#5CA4EA]">✓</span>
                  <span className="line-through">{item.text}</span>
                </button>
                {item.spot && (
                  <span className="text-[10px] opacity-75">{item.spot}</span>
                )}
                <button
                  type="button"
                  data-sound="delete"
                  onClick={() => onDelete(item.id)}
                  className="px-1 font-bold hover:text-[#BE185D]"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}