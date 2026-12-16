"use client";

import { FormEvent, useMemo, useState } from "react";
import { VaultItem, VaultTag } from "@/types/catet";

interface AntiSinkVaultProps {
  items: VaultItem[];
  onAdd: (payload: { title: string; content: string; tag: VaultTag }) => void;
  onToggleArchive: (id: string) => void;
  onDelete: (id: string) => void;
}

const TAGS: VaultTag[] = ["Penting", "Resep", "Modul", "Link"];

const TAG_STYLES: Record<VaultTag, string> = {
  Penting: "bg-[#FDE4EC] text-[#9E355A] border-[#F6C3D4]",
  Resep: "bg-[#FFF0E5] text-[#9A4E24] border-[#F7D4BC]",
  Modul: "bg-[#E3F1FC] text-[#28547D] border-[#BFE0FA]",
  Link: "bg-[#EDE9FE] text-[#553C9A] border-[#D8CEFC]",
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
    // Lanjut ke fallback di bawah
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
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === item.id ? null : prev));
      }, 1800);
    }
  };

  return (
    <section
      aria-label="Brankas anti-kelelep"
      className="animate-soft-enter rounded-3xl border border-[#F4C4D5] bg-gradient-to-b from-[#FFF7FA] to-white p-4 shadow-sm"
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-semibold text-[#3B2D38]">
            Brankas Anti-Kelelep
          </h2>
          <p className="text-xs text-[#6E5D6A]">
            Simpan chat penting, resep, modul, atau link biar gak tenggelam
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsComposerOpen((prev) => !prev)}
          className="min-h-[38px] shrink-0 rounded-2xl bg-[#CFE7FA] px-3.5 py-1.5 text-xs font-bold text-[#2A3142] transition hover:bg-[#B9DCFA] active:scale-95"
        >
          {isComposerOpen ? "Tutup" : "+ Simpan Baru"}
        </button>
      </div>

      {isComposerOpen && (
        <form
          onSubmit={handleSave}
          className="animate-soft-enter mb-4 space-y-2.5 rounded-2xl border border-[#DCEBFA] bg-[#F7FBFF] p-3"
        >
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Judul singkat (opsional, otomatis dari teks kalau kosong)"
            className="min-h-[42px] w-full rounded-xl border border-[#D4E3F2] bg-white px-3 text-xs font-medium text-[#2A3142] placeholder-[#8590A6] outline-none focus:border-[#94C9F5]"
          />

          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Tempel potongan chat, resep masakan, link materi, atau catatan modul..."
            className="w-full rounded-xl border border-[#D4E3F2] bg-white p-3 text-sm leading-relaxed text-[#2A3142] placeholder-[#8590A6] outline-none focus:border-[#94C9F5]"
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
                    className={`min-h-[32px] rounded-full border px-3 text-xs font-semibold transition active:scale-95 ${
                      active
                        ? `${TAG_STYLES[tag]} ring-2 ring-[#2A3142]/15`
                        : "border-[#E3DCE0] bg-white text-[#6C6269]"
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>

            <button
              type="submit"
              disabled={!content.trim()}
              className="min-h-[38px] rounded-xl bg-[#F6B4CB] px-4 text-xs font-bold text-[#3B2D38] transition hover:bg-[#F29FBC] active:scale-95 disabled:opacity-45"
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
            className="min-h-[42px] w-full rounded-2xl border border-[#E6D7DF] bg-[#FFFDFB] pl-9 pr-3.5 text-sm text-[#2A3142] placeholder-[#8E808A] outline-none focus:border-[#F2A6C0] focus:ring-2 focus:ring-[#FDE4EC]"
          />
          <svg
            viewBox="0 0 20 20"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 fill-none stroke-[#8E808A] stroke-[2]"
          >
            <circle cx="9" cy="9" r="5.5" />
            <path d="M13.2 13.2L16.5 16.5" strokeLinecap="round" />
          </svg>
        </div>

        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {(["Semua", ...TAGS] as const).map((tag) => {
              const active = filterTag === tag;
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setFilterTag(tag)}
                  className={`min-h-[30px] rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                    active
                      ? "bg-[#2A3142] text-white"
                      : "bg-[#F3EEF1] text-[#5F555C] hover:bg-[#EAE1E6]"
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
            className={`min-h-[30px] shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold transition ${
              showArchived
                ? "border-[#9CCBF4] bg-[#E3F1FC] text-[#244D75]"
                : "border-[#E6DCE2] bg-white text-[#6E5D6A]"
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
                className="animate-soft-enter rounded-2xl border border-[#E7DDE3] bg-white p-3.5 transition hover:border-[#CFE7FA]"
              >
                <div className="mb-1.5 flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold leading-snug text-[#2A3142]">
                    {item.title}
                  </h3>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${TAG_STYLES[item.tag]}`}
                  >
                    {item.tag}
                  </span>
                </div>

                <p className="whitespace-pre-wrap break-words rounded-xl bg-[#FAF8FA] p-2.5 text-xs leading-relaxed text-[#433A42]">
                  {item.content}
                </p>

                <div className="mt-2.5 flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(item)}
                    className={`min-h-[34px] rounded-xl px-3 py-1 text-xs font-bold transition active:scale-95 ${
                      isCopied
                        ? "animate-pop-check bg-[#CFE7FA] text-[#1E4770]"
                        : "bg-[#FDE4EC] text-[#8E3253] hover:bg-[#F9C8D9]"
                    }`}
                  >
                    {isCopied ? "Tersalin!" : "Salin"}
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleArchive(item.id)}
                    className="min-h-[34px] rounded-xl border border-[#E4DCE1] bg-white px-2.5 py-1 text-xs font-semibold text-[#5E545B] transition hover:bg-[#F5F2F4] active:scale-95"
                  >
                    {item.archived ? "Pulihkan" : "Arsip"}
                  </button>

                  <button
                    type="button"
                    onClick={() => onDelete(item.id)}
                    className="min-h-[34px] rounded-xl px-2.5 py-1 text-xs font-semibold text-[#A34867] transition hover:bg-[#FFF0F5] active:scale-95"
                  >
                    Hapus
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-3 rounded-2xl border border-dashed border-[#E6D6DF] bg-[#FFFDFB] px-4 py-6 text-center">
          <p className="text-xs font-medium text-[#7C6B77]">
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