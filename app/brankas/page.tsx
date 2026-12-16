"use client";

import { FormEvent, useState } from "react";
import PageHeader from "@/components/PageHeader";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { triggerPopup } from "@/lib/feedback";
import { VaultItem, VaultTag } from "@/types/catet";

const TAGS: VaultTag[] = ["Penting", "Resep", "Modul", "Link"];

function formatCreatedDate(value: string | number): string {
  if (typeof value === "number") {
    return new Date(value).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
    });
  }
  return value;
}

export default function BrankasPage() {
  const [items, setItems] = useLocalStorage<VaultItem[]>(
    "catet:anti-sink-vault:v1",
    []
  );

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tag, setTag] = useState<VaultTag>("Penting");
  const [filterTag, setFilterTag] = useState<string>("Semua");
  const [showArchived, setShowArchived] = useState(false);
  const [search, setSearch] = useState("");

  const handleAdd = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanedTitle = title.trim();
    const cleanedContent = content.trim();
    if (!cleanedTitle || !cleanedContent) return;

    const newItem: VaultItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: cleanedTitle,
      content: cleanedContent,
      tag,
      archived: false,
      createdAt: new Date().toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
      }),
    };

    setItems((prev) => [newItem, ...prev]);
    setTitle("");
    setContent("");
    setShowArchived(false);

    triggerPopup({
      title: "Tersimpan di brankas",
      message: newItem.title,
      tone: "pink",
    });
  };

  const handleToggleArchive = (id: string) => {
    const target = items.find((item) => item.id === id);
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, archived: !item.archived } : item
      )
    );

    if (target) {
      triggerPopup({
        title: target.archived
          ? "Dipulihkan ke brankas aktif"
          : "Dipindah ke arsip",
        message: target.title,
        tone: "blue",
      });
    }
  };

  const handleDelete = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    triggerPopup({
      title: "Catatan dihapus",
      tone: "pink",
    });
  };

  const activeCount = items.filter((item) => !item.archived).length;
  const archivedCount = items.filter((item) => item.archived).length;

  const filteredItems = items.filter((item) => {
    if (Boolean(item.archived) !== showArchived) return false;
    const matchTag = filterTag === "Semua" || item.tag === filterTag;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.content.toLowerCase().includes(q);
    return matchTag && matchSearch;
  });

  return (
    <main className="mx-auto w-full max-w-3xl px-5 pb-24 pt-6 lg:px-8 lg:pb-12 lg:pt-7">
      <PageHeader
        title="Brankas Anti-Kelelep"
        subtitle="Simpan potongan chat penting, resep, modul, dan link biar nggak tenggelam"
      />

      <div className="space-y-6">
        <section className="rounded-[26px] border-2 border-[#F8BBD0] bg-white p-5 shadow-[0_8px_24px_rgba(244,114,182,0.08)]">
          <form onSubmit={handleAdd} className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {TAGS.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTag(t)}
                  className={`rounded-full px-3.5 py-1 text-xs font-bold transition ${
                    tag === t
                      ? "bg-[#5CA4EA] text-white"
                      : "bg-[#EEF7FF] text-[#245482] hover:bg-[#DCEEFF]"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Judul singkat, misal: Link Zoom / Format Tugas / Resep"
              className="min-h-[42px] w-full rounded-2xl border border-[#F5D0DF] bg-[#FFF8FB] px-3.5 text-sm font-semibold text-[#2A3142] outline-none focus:border-[#EC4899]"
            />

            <textarea
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Tempel isi chat, catatan, atau URL di sini..."
              className="w-full rounded-2xl border border-[#F5D0DF] bg-[#FFF8FB] p-3.5 text-xs font-medium text-[#2A3142] outline-none focus:border-[#EC4899]"
            />

            <button
              type="submit"
              data-sound="save"
              disabled={!title.trim() || !content.trim()}
              className="min-h-[42px] rounded-2xl bg-gradient-to-r from-[#FF8FB7] to-[#EC4899] px-5 text-xs font-bold text-white shadow-xs transition disabled:opacity-45"
            >
              Simpan ke brankas
            </button>
          </form>
        </section>

        <section className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowArchived(false)}
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  !showArchived
                    ? "bg-[#2A3142] text-white"
                    : "border border-[#E5D7DF] bg-white text-[#6E5D6A]"
                }`}
              >
                Aktif ({activeCount})
              </button>
              <button
                type="button"
                onClick={() => setShowArchived(true)}
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  showArchived
                    ? "bg-[#2A3142] text-white"
                    : "border border-[#E5D7DF] bg-white text-[#6E5D6A]"
                }`}
              >
                Arsip ({archivedCount})
              </button>
            </div>

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari di brankas..."
              className="min-h-[36px] w-full rounded-full border border-[#F5D0DF] bg-white px-3.5 text-xs text-[#2A3142] outline-none focus:border-[#EC4899] sm:w-56"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {["Semua", ...TAGS].map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterTag(t)}
                className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                  filterTag === t
                    ? "bg-[#EC4899] text-white"
                    : "border border-[#F5D0DF] bg-white text-[#6E5D6A] hover:bg-[#FFF5F9]"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {filteredItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#F3C6D7] bg-white p-6 text-center text-xs text-[#7A6271]">
              {showArchived
                ? "Belum ada catatan di arsip."
                : "Belum ada catatan yang cocok di brankas."}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {filteredItems.map((item) => {
                const isUrl = /^https?:\/\//i.test(item.content.trim());
                return (
                  <div
                    key={item.id}
                    className="flex flex-col justify-between rounded-2xl border-2 border-[#F5D0DF] bg-white p-4 shadow-[0_6px_18px_rgba(244,114,182,0.06)]"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#DCEEFF] px-2.5 py-0.5 text-[10px] font-bold text-[#245482]">
                          {item.tag}
                        </span>
                        <span className="text-[10px] font-medium text-[#8E7D87]">
                          {formatCreatedDate(item.createdAt)}
                        </span>
                      </div>
                      <h3 className="mt-2 text-sm font-bold text-[#2A3142]">
                        {item.title}
                      </h3>
                      <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed text-[#5C5058]">
                        {item.content}
                      </p>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#F5E6ED] pt-2.5">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          data-sound="check"
                          onClick={() => {
                            navigator.clipboard?.writeText(item.content);
                            triggerPopup({
                              title: "Isi catatan disalin",
                              tone: "blue",
                            });
                          }}
                          className="rounded-xl bg-[#EEF7FF] px-2.5 py-1 text-[11px] font-bold text-[#245482] hover:bg-[#DCEEFF]"
                        >
                          Salin
                        </button>
                        {isUrl && (
                          <a
                            href={item.content.trim()}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-xl bg-[#FDE4EC] px-2.5 py-1 text-[11px] font-bold text-[#B82E62]"
                          >
                            Buka link
                          </a>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleArchive(item.id)}
                          className="text-[11px] font-bold text-[#6E5D6A] hover:text-[#245482]"
                        >
                          {item.archived ? "Pulihkan" : "Arsip"}
                        </button>
                        <button
                          type="button"
                          data-sound="delete"
                          onClick={() => handleDelete(item.id)}
                          className="text-[11px] font-bold text-[#8E7D87] hover:text-[#BE185D]"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}