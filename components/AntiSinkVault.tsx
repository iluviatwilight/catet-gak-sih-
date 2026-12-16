"use client";

import { FormEvent, useMemo, useState } from "react";
import { triggerPopup } from "@/lib/feedback";
import { VaultItem, VaultTag } from "@/types/catet";

interface AntiSinkVaultProps {
  items: VaultItem[];
  onAdd: (payload: { title: string; content: string; tag: VaultTag }) => void;
  onToggleArchive: (id: string) => void;
  onDelete: (id: string) => void;
}

const TAGS: VaultTag[] = ["Penting", "Resep", "Modul", "Link"];

const TAG_STYLES: Record<VaultTag, string> = {
  Penting: "bg-[#FF8FB7] text-white border-[#F472B6]",
  Resep: "bg-[#FDBA74] text-[#431407] border-[#FB923C]",
  Modul: "bg-[#60A5FA] text-white border-[#3B82F6]",
  Link: "bg-[#A78BFA] text-white border-[#8B5CF6]",
};

function buildFallbackTitle(content: string): string {
  const firstLine =
    content
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line.length > 0) ?? "Catatan tersimpan";

  if (firstLine.length <= 44) return firstLine;
  return `${firstLine.slice(0, 44).trimEnd()}...`;
}

async function copyTextSafe(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function AntiSinkVault({
  items,
  onAdd,
  onToggleArchive,
  onDelete,
}: AntiSinkVaultProps) {
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [selectedTag, setSelectedTag] = useState<VaultTag>("Penting");

  const [searchQuery, setSearchQuery] = useState("");
  const [filterTag, setFilterTag] = useState<"Semua" | VaultTag>("Semua");
  const [showArchived, setShowArchived] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const archivedCount = useMemo(
    () => items.filter((item) => item.archived).length,
    [items]
  );

  const filteredItems = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (item.archived !== showArchived) return false;
      if (filterTag !== "Semua" && item.tag !== filterTag) return false;
      if (!keyword) return true;
      return (
        item.title.toLowerCase().includes(keyword) ||
        item.content.toLowerCase().includes(keyword)
      );
    });
  }, [items, showArchived, filterTag, searchQuery]);

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const trimmedContent = content.trim();
    if (!trimmedContent) return;

    const finalTitle = title.trim() || buildFallbackTitle(trimmedContent);

    onAdd({
      title: finalTitle,
      content: trimmedContent,
      tag: selectedTag,
    });

    triggerPopup({
      title: "Tersimpan di Brankas!",
      message: `${finalTitle} aman biar gak kelelep.`,
      tone: "pink",
    });

    setTitle("");
    setContent("");
    setSelectedTag("Penting");
    setShowArchived(false);
    setIsComposerOpen(false);
  };

  const handleCopy = async (item: VaultItem) => {
    const success = await copyTextSafe(item.content);
    if (success) {
      setCopiedId(item.id);
      triggerPopup({
        title: "Tersalin ke Clipboard!",
        message: item.title,
        tone: "blue",
      });
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === item.id ? null : prev));
      }, 1800);
    }
  };

  return (
    <section
      aria-label="Brankas anti-kelelep"
      className="animate-soft-enter rounded-[26px] border-2 border-[#F8BBD0] bg-white p-4 shadow-[0_8px_24px_rgba(244,114,182,0.12)]"
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold text-[#2A3142]">
            Brankas Anti-Kelelep
          </h2>
          <p className="text-xs text-[#6E5D6A]">
            Simpan chat penting, resep, modul, atau link biar gak tenggelam
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsComposerOpen((prev) => !prev)}
          className="min-h-[38px] shrink-0 rounded-2xl bg-gradient-to-r from-[#FF8FB7] to-[#7AB8F5] px-4 py-1.5 text-xs font-bold text-white shadow-xs transition hover:brightness-105"
        >
          {isComposerOpen ? "Tutup" : "+ Simpan Baru"}
        </button>
      </div>

      {isComposerOpen && (
        <form
          onSubmit={handleSave}
          className="animate-soft-enter mb-4 space-y-2.5 rounded-2xl border-2 border-[#B9DCF8] bg-[#F2F8FF] p-3.5"
        >
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul singkat (opsional, otomatis dari teks kalau kosong)"
            className="min-h-[42px] w-full rounded-xl border border-[#B9DCF8] bg-white px-3 text-xs font-semibold text-[#2A3142] placeholder-[#8590A6] outline-none focus:border-[#5CA4EA]"
          />

          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Tempel potongan chat, resep masakan, link materi, atau catatan modul..."
            className="w-full rounded-xl border border-[#B9DCF8] bg-white p-3 text-sm leading-relaxed text-[#2A3142] placeholder-[#8590A6] outline-none focus:border-[#5CA4EA]"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {TAGS.map((tag) => {
                const active = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setSelectedTag(tag)}
                    className={`min-h-[32px] rounded-full border px-3 text-xs font-bold transition ${
                      active
                        ? `${TAG_STYLES[tag]} ring-2 ring-[#2A3142]/20`
                        : "border-[#DCE6F2] bg-white text-[#5C667E]"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>

            <button
              type="submit"
              data-sound="save"
              disabled={!content.trim()}
              className="min-h-[38px] rounded-xl bg-[#EC4899] px-4 text-xs font-bold text-white transition hover:bg-[#DB2777] disabled:opacity-45"
            >
              Simpan ke Brankas
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2.5">
        <div className="relative">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari judul, isi chat, resep, atau link..."
            className="min-h-[42px] w-full rounded-2xl border-2 border-[#F5D0DF] bg-[#FFF8FB] pl-9 pr-3.5 text-sm font-medium text-[#2A3142] placeholder-[#8E808A] outline-none focus:border-[#EC4899] focus:bg-white"
          />
          <svg
            viewBox="0 0 20 20"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 fill-none stroke-[#EC4899] stroke-[2.2]"
          >
            <circle cx="9" cy="9" r="5.5" />
            <path d="M13.2 13.2L16.5 16.5" strokeLinecap="round" />
          </svg>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(["Semua", ...TAGS] as const).map((tag) => {
              const active = filterTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setFilterTag(tag)}
                  className={`min-h-[30px] rounded-full px-3 py-1 text-xs font-bold transition ${
                    active
                      ? "bg-[#2A3142] text-white"
                      : "bg-[#F8ECF2] text-[#6B5864] hover:bg-[#F3DCE7]"
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowArchived((prev) => !prev)}
            className={`min-h-[30px] shrink-0 rounded-full border px-3 py-1 text-xs font-bold transition ${
              showArchived
                ? "border-[#5CA4EA] bg-[#5CA4EA] text-white"
                : "border-[#DCEBF9] bg-[#EEF7FF] text-[#245482]"
            }`}
          >
            {showArchived ? "Lihat Aktif" : `Arsip (${archivedCount})`}
          </button>
        </div>
      </div>

      {filteredItems.length > 0 ? (
        <div className="mt-3 space-y-2.5">
          {filteredItems.map((item) => {
            const isCopied = copiedId === item.id;
            return (
              <article
                key={item.id}
                className="animate-soft-enter rounded-2xl border-2 border-[#F5DCE6] bg-[#FFFBFD] p-3.5 transition hover:border-[#9CCBF4]"
              >
                <div className="mb-1.5 flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold leading-snug text-[#2A3142]">
                    {item.title}
                  </h3>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${TAG_STYLES[item.tag]}`}
                  >
                    {item.tag}
                  </span>
                </div>

                <p className="whitespace-pre-wrap break-words rounded-xl border border-[#EEF2F7] bg-white p-2.5 text-xs leading-relaxed text-[#38323A]">
                  {item.content}
                </p>

                <div className="mt-2.5 flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    data-sound="check"
                    onClick={() => handleCopy(item)}
                    className={`min-h-[34px] rounded-xl px-3.5 py-1 text-xs font-bold transition ${
                      isCopied
                        ? "animate-pop-check bg-[#5CA4EA] text-white"
                        : "bg-[#FF8FB7] text-white hover:bg-[#F472B6]"
                    }`}
                  >
                    {isCopied ? "Tersalin!" : "Salin"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      onToggleArchive(item.id);
                      triggerPopup({
                        title: item.archived
                          ? "Catatan Dipulihkan"
                          : "Dipindah ke Arsip",
                        message: item.title,
                        tone: "blue",
                      });
                    }}
                    className="min-h-[34px] rounded-xl border border-[#DCEBF9] bg-[#EEF7FF] px-3 py-1 text-xs font-bold text-[#245482] transition hover:bg-[#DCEEFF]"
                  >
                    {item.archived ? "Pulihkan" : "Arsip"}
                  </button>

                  <button
                    type="button"
                    data-sound="delete"
                    onClick={() => {
                      onDelete(item.id);
                      triggerPopup({
                        title: "Catatan Dihapus",
                        tone: "pink",
                      });
                    }}
                    className="min-h-[34px] rounded-xl px-2.5 py-1 text-xs font-bold text-[#BE185D] transition hover:bg-[#FDE4EC]"
                  >
                    Hapus
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-3 rounded-2xl border-2 border-dashed border-[#F3C6D7] bg-[#FFF8FB] px-4 py-6 text-center">
          <p className="text-xs font-semibold text-[#7C6B77]">
            {showArchived
              ? "Belum ada catatan di folder arsip."
              : searchQuery || filterTag !== "Semua"
                ? "Gak ketemu catatan yang cocok dengan pencarianmu."
                : "Brankas masih kosong. Simpan pesan atau link penting sebelum tenggelam di chat!"}
          </p>
        </div>
      )}
    </section>
  );
}