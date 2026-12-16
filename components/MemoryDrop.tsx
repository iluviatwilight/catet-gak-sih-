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
  const [input, setInput] = useState("");
  const [justAdded, setJustAdded] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;

    onAdd(trimmed);
    setInput("");
    setJustAdded(true);
    triggerPopup({
      title: "Ingatan Dititipin!",
      message: trimmed,
      tone: "pink",
    });
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <section
      aria-label="Titip ingatan cepat"
      className="animate-soft-enter rounded-[26px] border-2 border-[#F8BBD0] bg-white p-4 shadow-[0_8px_24px_rgba(244,114,182,0.1)]"
    >
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="font-display text-base font-bold text-[#2A3142]">
            Titip Ingatan Cepat
          </h2>
          <p className="text-xs text-[#6E5D6A]">
            Catat posisi barang atau hal kecil yang baru kepikiran
          </p>
        </div>
        {justAdded && (
          <span className="animate-pop-check rounded-full bg-[#FF8FB7] px-3 py-1 text-[11px] font-bold text-white">
            Dititipin!
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Contoh: Kunci motor di laci meja..."
          className="min-h-[44px] flex-1 rounded-2xl border-2 border-[#F5D0DF] bg-[#FFF8FB] px-3.5 text-sm font-medium text-[#2A3142] placeholder-[#9B8592] outline-none transition focus:border-[#EC4899] focus:bg-white"
        />
        <button
          type="submit"
          data-sound="save"
          disabled={!input.trim()}
          className="min-h-[44px] shrink-0 rounded-2xl bg-gradient-to-r from-[#FF8FB7] to-[#F472B6] px-4 text-sm font-bold text-white shadow-xs transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45"
        >
          Titip
        </button>
      </form>

      {items.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {items.map((item) => (
            <li
              key={item.id}
              className={`animate-soft-enter flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 transition-all ${
                item.done
                  ? "border-[#EAE2E6] bg-[#FAF7F8] opacity-65"
                  : "border-[#B9DCF8] bg-[#EFF7FF]"
              }`}
            >
              <button
                type="button"
                data-sound="check"
                onClick={() => {
                  onToggle(item.id);
                  if (!item.done) {
                    triggerPopup({
                      title: "Satu Ingatan Beres!",
                      message: item.text,
                      tone: "blue",
                    });
                  }
                }}
                aria-label={
                  item.done ? "Tandai belum selesai" : "Tandai selesai"
                }
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition ${
                  item.done
                    ? "animate-pop-check border-[#5CA4EA] bg-[#5CA4EA] text-white"
                    : "border-[#8CBDE8] bg-white hover:border-[#EC4899]"
                }`}
              >
                {item.done && (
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
                onClick={() => onToggle(item.id)}
                className={`flex-1 cursor-pointer select-none text-sm leading-snug transition-all ${
                  item.done
                    ? "text-[#7D757B] line-through decoration-[#EC4899] decoration-2"
                    : "font-semibold text-[#2A3142]"
                }`}
              >
                {item.text}
              </span>

              <button
                type="button"
                data-sound="delete"
                onClick={() => {
                  onDelete(item.id);
                  triggerPopup({
                    title: "Ingatan Dihapus",
                    tone: "pink",
                  });
                }}
                aria-label="Hapus ingatan"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[#8A7D86] transition hover:bg-[#FDE4EC] hover:text-[#BE185D]"
              >
                <svg
                  viewBox="0 0 20 20"
                  className="h-4 w-4 fill-none stroke-current stroke-[2]"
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
      ) : (
        <p className="mt-3 rounded-2xl border border-dashed border-[#F3C6D7] bg-[#FFF7FA] px-3 py-3 text-center text-xs font-medium text-[#88707E]">
          Masih kosong. Kalau ada yang baru keinget, langsung titip di atas ya.
        </p>
      )}
    </section>
  );
}