"use client";

import { FormEvent, useState } from "react";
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
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  return (
    <section
      aria-label="Titip ingatan cepat"
      className="animate-soft-enter rounded-3xl border border-[#F5C6D6] bg-white p-4 shadow-sm"
    >
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="font-display text-base font-semibold text-[#3B2D38]">
            Titip Ingatan Cepat
          </h2>
          <p className="text-xs text-[#6E5D6A]">
            Biar gak lupa naruh barang atau hal kecil yang baru kepikiran
          </p>
        </div>
        {justAdded && (
          <span className="animate-pop-check rounded-full bg-[#FDE4EC] px-2.5 py-1 text-[11px] font-semibold text-[#A83860]">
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
          className="min-h-[44px] flex-1 rounded-2xl border border-[#E5D3DC] bg-[#FFFDFB] px-3.5 text-sm text-[#3B2D38] placeholder-[#948390] outline-none transition focus:border-[#F2A6C0] focus:ring-2 focus:ring-[#FDE4EC]"
        />
        <button
          type="submit"
          disabled={!input.trim()}
          className="min-h-[44px] shrink-0 rounded-2xl bg-[#F6B4CB] px-4 text-sm font-bold text-[#3B2D38] transition hover:bg-[#F29FBC] active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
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
                  ? "border-[#EAE6E8] bg-[#FAF8F9] opacity-65"
                  : "border-[#DCEBFA] bg-[#F5FAFF]"
              }`}
            >
              <button
                type="button"
                onClick={() => onToggle(item.id)}
                aria-label={
                  item.done ? "Tandai belum selesai" : "Tandai selesai"
                }
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition active:scale-90 ${
                  item.done
                    ? "animate-pop-check border-[#8BC2F0] bg-[#B8DCFA] text-[#2A3142]"
                    : "border-[#B6C7D8] bg-white hover:border-[#8BC2F0]"
                }`}
              >
                {item.done && (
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
                onClick={() => onToggle(item.id)}
                className={`flex-1 cursor-pointer select-none text-sm leading-snug transition-all ${
                  item.done
                    ? "text-[#7D757B] line-through decoration-[#B88B9D] decoration-2"
                    : "font-medium text-[#2A3142]"
                }`}
              >
                {item.text}
              </span>

              <button
                type="button"
                onClick={() => onDelete(item.id)}
                aria-label="Hapus ingatan"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-[#8A7D86] transition hover:bg-[#FDE4EC] hover:text-[#B43B64] active:scale-90"
              >
                <svg
                  viewBox="0 0 20 20"
                  className="h-4 w-4 fill-none stroke-current stroke-[1.8]"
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
        <p className="mt-3 rounded-2xl bg-[#FFF8FA] px-3 py-2.5 text-center text-xs text-[#887683]">
          Masih kosong. Kalau ada yang baru keinget, langsung titip di atas ya.
        </p>
      )}
    </section>
  );
}