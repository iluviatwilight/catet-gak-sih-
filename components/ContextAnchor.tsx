"use client";

import { useEffect, useRef, useState } from "react";
import { ContextFocus } from "@/types/catet";

interface ContextAnchorProps {
  value: ContextFocus;
  onChange: (next: ContextFocus) => void;
}

function formatTimeNow(): string {
  return new Date().toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ContextAnchor({ value, onChange }: ContextAnchorProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(value.text);
  const inputRef = useRef<HTMLInputElement>(null);
  const cancelledRef = useRef(false);

  useEffect(() => {
    if (!isEditing) {
      setDraft(value.text);
    }
  }, [value.text, isEditing]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const startEditing = () => {
    cancelledRef.current = false;
    setDraft(value.text);
    setIsEditing(true);
  };

  const commitEdit = () => {
    if (cancelledRef.current) {
      cancelledRef.current = false;
      return;
    }
    const cleaned = draft.trim();
    setIsEditing(false);
    if (cleaned !== value.text) {
      onChange({
        text: cleaned,
        updatedAt: cleaned ? formatTimeNow() : null,
      });
    }
  };

  const cancelEdit = () => {
    cancelledRef.current = true;
    setDraft(value.text);
    setIsEditing(false);
  };

  return (
    <section
      aria-label="Fokus aktivitas saat ini"
      className="animate-soft-enter rounded-3xl border border-[#B9DCF8] bg-gradient-to-br from-[#E3F1FC] via-[#EEF6FD] to-[#FDE4EC] p-4 shadow-sm transition-all"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#F48FB1] ring-4 ring-[#F9C8D9]/50" />
          <h2 className="font-display text-base font-semibold tracking-wide text-[#2A3142]">
            Lagi Ngapain Sekarang?
          </h2>
        </div>

        {!isEditing && (
          <button
            type="button"
            onClick={startEditing}
            className="min-h-[34px] rounded-full border border-[#B9DCF8] bg-white/85 px-3 py-1 text-xs font-semibold text-[#2A3142] transition hover:bg-white active:scale-95"
          >
            {value.text ? "Ubah" : "Isi Fokus"}
          </button>
        )}
      </div>

      {isEditing ? (
        <div className="space-y-1.5">
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commitEdit}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                commitEdit();
              } else if (e.key === "Escape") {
                e.preventDefault();
                cancelEdit();
              }
            }}
            placeholder="Misal: Ngerjain laporan bab 2, jangan buka TikTok dulu..."
            className="min-h-[46px] w-full rounded-2xl border border-[#9CCBF4] bg-white px-3.5 py-2.5 text-sm font-medium text-[#2A3142] placeholder-[#7B849B] outline-none ring-2 ring-[#CFE7FA] transition"
          />
          <p className="px-1 text-[11px] text-[#566078]">
            Tekan <span className="font-semibold">Enter</span> untuk simpan,{" "}
            <span className="font-semibold">Esc</span> untuk batal.
          </p>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={0}
          onClick={startEditing}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              startEditing();
            }
          }}
          className="min-h-[52px] cursor-pointer rounded-2xl border border-white/80 bg-white/75 px-3.5 py-3 transition hover:bg-white/95 active:scale-[0.99]"
        >
          {value.text ? (
            <div>
              <p className="text-[15px] font-semibold leading-snug text-[#2A3142]">
                {value.text}
              </p>
              {value.updatedAt && (
                <p className="mt-1 text-[11px] text-[#646F87]">
                  Dipasang pukul {value.updatedAt}
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm text-[#6B748C]">
              Belum ada jangkar fokus. Ketuk di sini biar gak gampang kebawa
              distraksi...
            </p>
          )}
        </div>
      )}
    </section>
  );
}