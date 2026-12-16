"use client";

import { useEffect, useRef, useState } from "react";
import { triggerPopup } from "@/lib/feedback";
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
      triggerPopup({
        title: cleaned ? "Fokus Dipasang!" : "Fokus Dikosongkan",
        message: cleaned || "Jangkar fokus saat ini dibersihkan.",
        tone: "pink",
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
      className="animate-soft-enter rounded-[28px] bg-gradient-to-r from-[#FF8BB5] via-[#F77EB0] to-[#98BDF7] p-5 text-white shadow-[0_12px_28px_rgba(244,114,182,0.28)] transition-all"
    >
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-white ring-4 ring-white/30" />
          <h2 className="font-display text-base font-bold tracking-wide">
            Lagi Ngapain Sekarang?
          </h2>
        </div>

        {!isEditing && (
          <button
            type="button"
            onClick={startEditing}
            className="min-h-[34px] rounded-full bg-white px-3.5 py-1 text-xs font-bold text-[#C9366E] shadow-xs transition hover:bg-[#FFF5F9]"
          >
            {value.text ? "Ubah Fokus" : "Pasang Fokus"}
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
            className="min-h-[46px] w-full rounded-2xl border-2 border-white bg-white px-3.5 py-2.5 text-sm font-semibold text-[#2A3142] placeholder-[#8A7A85] outline-none shadow-sm"
          />
          <p className="px-1 text-[11px] font-medium text-white/95">
            Tekan <span className="font-bold">Enter</span> untuk simpan,{" "}
            <span className="font-bold">Esc</span> untuk batal.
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
          className="min-h-[56px] cursor-pointer rounded-2xl border border-white/35 bg-white/20 px-4 py-3 backdrop-blur-xs transition hover:bg-white/30"
        >
          {value.text ? (
            <div>
              <p className="text-base font-bold leading-snug text-white">
                {value.text}
              </p>
              {value.updatedAt && (
                <p className="mt-1 text-[11px] font-medium text-white/90">
                  Dipasang pukul {value.updatedAt}
                </p>
              )}
            </div>
          ) : (
            <p className="text-sm font-medium text-white/95">
              Belum ada jangkar fokus. Ketuk di sini biar gak kebawa distraksi...
            </p>
          )}
        </div>
      )}
    </section>
  );
}