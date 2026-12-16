"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { isSoundEnabled, setSoundEnabled } from "@/lib/alarmSound";
import { triggerPopup } from "@/lib/feedback";
import {
  ContextFocus,
  DailyTarget,
  DEFAULT_CHECKLISTS,
  DEFAULT_REMINDERS,
  DepartureReminder,
  MemoryItem,
  SituationChecklists,
  VaultItem,
} from "@/types/catet";

export default function DashboardPage() {
  const [todayLabel, setTodayLabel] = useState("");
  const [quickSearch, setQuickSearch] = useState("");
  const [soundOn, setSoundOn] = useState(true);

  const [contextFocus] = useLocalStorage<ContextFocus>(
    "catet:context-focus:v1",
    { text: "", updatedAt: null }
  );

  const [memories, setMemories] = useLocalStorage<MemoryItem[]>(
    "catet:memory-drop:v1",
    []
  );

  const [dailyTarget, setDailyTarget] = useLocalStorage<DailyTarget>(
    "catet:daily-target:v1",
    { dateKey: "1970-01-01", text: "", done: false, lowEnergy: false }
  );

  const [checklists, setChecklists] = useLocalStorage<SituationChecklists>(
    "catet:quick-checklist:v1",
    DEFAULT_CHECKLISTS
  );

  const [vaultItems] = useLocalStorage<VaultItem[]>(
    "catet:anti-sink-vault:v1",
    []
  );

  const [reminders, setReminders] = useLocalStorage<DepartureReminder[]>(
    "catet:reminders:v1",
    DEFAULT_REMINDERS
  );

  useEffect(() => {
    setTodayLabel(
      new Date().toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
      })
    );
    setSoundOn(isSoundEnabled());

    const syncSound = (e: Event) => {
      const custom = e as CustomEvent<boolean>;
      if (typeof custom.detail === "boolean") {
        setSoundOn(custom.detail);
      }
    };
    window.addEventListener("catet:sound-setting", syncSound);
    return () => window.removeEventListener("catet:sound-setting", syncSound);
  }, []);

  const activeMemories = memories.filter((m) => !m.done);
  const activeVault = vaultItems.filter((v) => !v.archived);
  const activeReminders = reminders.filter((r) => r.enabled);
  const keluarRumahList = checklists["Keluar Rumah"] ?? [];
  const keluarSafeCount = keluarRumahList.filter((i) => i.checked).length;

  const filteredVaultPreview = quickSearch.trim()
    ? activeVault.filter(
        (v) =>
          v.title.toLowerCase().includes(quickSearch.toLowerCase()) ||
          v.content.toLowerCase().includes(quickSearch.toLowerCase())
      )
    : activeVault.slice(0, 3);

  const toggleKeluarItem = (id: string) => {
    const target = keluarRumahList.find((i) => i.id === id);
    if (!target) return;

    const nextCheckedCount = keluarRumahList.filter((item) =>
      item.id === id ? !item.checked : item.checked
    ).length;

    setChecklists((prev) => ({
      ...prev,
      "Keluar Rumah": prev["Keluar Rumah"].map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item
      ),
    }));

    if (
      !target.checked &&
      nextCheckedCount === keluarRumahList.length &&
      keluarRumahList.length > 0
    ) {
      triggerPopup({
        title: "Semua Aman (Keluar Rumah)!",
        message: "Semua barang sudah dicek. Kamu siap cabut!",
        tone: "celebrate",
        celebrate: true,
      });
    } else if (!target.checked) {
      triggerPopup({
        title: "Barang Aman!",
        message: `${target.label} sudah dicentang.`,
        tone: "blue",
      });
    }
  };

  const toggleReminder = (id: string) => {
    const found = reminders.find((r) => r.id === id);
    const nextState = found ? !found.enabled : true;

    setReminders((prev) =>
      prev.map((r) =>
        r.id === id ? { ...r, enabled: !r.enabled, lastTriggeredDate: null } : r
      )
    );

    if (found) {
      triggerPopup({
        title: nextState
          ? `Alarm ${found.time} Aktif!`
          : `Alarm ${found.time} Dimatikan`,
        message: found.label,
        tone: nextState ? "pink" : "blue",
      });
    }
  };

  const testAlarmNow = () => {
    const targetRem: DepartureReminder = activeReminders[0] ?? {
      id: "preview",
      label: "Waktunya Berangkat!",
      time: "Sekarang",
      situation: "Keluar Rumah",
      enabled: true,
      lastTriggeredDate: null,
    };
    window.dispatchEvent(
      new CustomEvent("catet:test-alarm", { detail: targetRem })
    );
  };

  const handleToggleSound = () => {
    const next = !soundOn;
    setSoundEnabled(next);
    setSoundOn(next);
    triggerPopup({
      title: next ? "Suara Tombol ON" : "Suara Tombol OFF",
      message: next
        ? "Bunyi pop lucu aktif pas tombol dipencet."
        : "Suara tombol dimatikan.",
      tone: next ? "pink" : "blue",
    });
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-24 pt-5 lg:px-7 lg:pb-10 lg:pt-6">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="lg:hidden">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#2A3142]">
            catet gak sih<span className="text-[#EC4899]">?</span>
          </h1>
          <p className="text-xs font-semibold text-[#7A6271]">
            {todayLabel || "Dashboard Pengingat"}
          </p>
        </div>

        <div className="relative order-3 w-full sm:order-2 sm:flex-1 lg:max-w-md">
          <input
            type="search"
            value={quickSearch}
            onChange={(e) => setQuickSearch(e.target.value)}
            placeholder="Cari catatan di brankas, resep, atau link..."
            className="min-h-[44px] w-full rounded-full border-2 border-[#F5D0DF] bg-white pl-10 pr-4 text-sm font-medium text-[#2A3142] placeholder-[#9B8592] shadow-2xs outline-none transition focus:border-[#EC4899]"
          />
          <svg
            viewBox="0 0 20 20"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 fill-none stroke-[#EC4899] stroke-[2.2]"
          >
            <circle cx="9" cy="9" r="5.5" />
            <path d="M13.2 13.2L16.5 16.5" strokeLinecap="round" />
          </svg>
        </div>

        <div className="order-2 flex items-center gap-2 sm:order-3">
          <button
            type="button"
            onClick={handleToggleSound}
            title="Aktif/Nonaktifkan Suara Tombol"
            className={`flex h-11 items-center gap-1.5 rounded-full border-2 px-3.5 text-xs font-bold transition ${
              soundOn
                ? "border-[#9CCBF4] bg-[#EEF7FF] text-[#245482]"
                : "border-[#E5DCE1] bg-white text-[#7A6B75]"
            }`}
          >
            <span>{soundOn ? "Suara: ON" : "Suara: OFF"}</span>
          </button>

          <button
            type="button"
            data-sound="none"
            onClick={testAlarmNow}
            title="Tes Bunyi Alarm Berangkat"
            className="relative flex h-11 items-center gap-2 rounded-full bg-gradient-to-r from-[#FF8FB7] to-[#F472B6] px-4 text-xs font-bold text-white shadow-[0_6px_16px_rgba(244,114,182,0.35)] transition hover:brightness-105"
          >
            <svg
              viewBox="0 0 20 20"
              className="h-4 w-4 fill-none stroke-current stroke-[2.2]"
            >
              <path
                d="M10 3a5 5 0 00-5 5v3l-1.5 2h13L15 11V8a5 5 0 00-5-5zm-1.5 13a1.5 1.5 0 003 0"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <span>Alarm ({activeReminders.length})</span>
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <section className="animate-soft-enter rounded-[30px] bg-gradient-to-r from-[#FF8BB5] via-[#F77EB0] to-[#8FBDF8] p-6 text-white shadow-[0_14px_32px_rgba(244,114,182,0.28)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-white/25 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
                Lagi Ngapain Sekarang?
              </span>
              {contextFocus.updatedAt && (
                <span className="text-xs font-semibold text-white/90">
                  Update {contextFocus.updatedAt}
                </span>
              )}
            </div>

            <h2 className="mt-3 font-display text-2xl font-bold leading-snug">
              {contextFocus.text
                ? contextFocus.text
                : "Belum ada jangkar fokus yang dipasang hari ini"}
            </h2>
            <p className="mt-1 text-xs font-medium text-white/90">
              Biar pas kebuka tab atau chat lain kamu langsung ingat lagi
              ngerjain apa.
            </p>

            <div className="mt-4 flex flex-wrap gap-2.5">
              <Link
                href="/fokus"
                className="inline-flex min-h-[40px] items-center rounded-full bg-white px-5 text-xs font-bold text-[#C9366E] shadow-sm transition hover:bg-[#FFF5F9]"
              >
                {contextFocus.text ? "Ubah Fokus" : "Pasang Fokus Sekarang"}
              </Link>
              <Link
                href="/ceklis"
                className="inline-flex min-h-[40px] items-center rounded-full border border-white/60 bg-white/20 px-4 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white/30"
              >
                Cek Barang Cabut
              </Link>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="animate-soft-enter flex flex-col justify-between rounded-[26px] border-2 border-[#F8BBD0] bg-white p-4 shadow-[0_8px_24px_rgba(244,114,182,0.1)]">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="rounded-full bg-[#FDE4EC] px-3 py-0.5 text-[11px] font-bold text-[#B82E62]">
                    {activeMemories.length} ingatan aktif
                  </span>
                  <Link
                    href="/ingatan"
                    className="text-xs font-bold text-[#EC4899] hover:underline"
                  >
                    Lihat semua →
                  </Link>
                </div>

                <h3 className="font-display text-lg font-bold text-[#2A3142]">
                  Titip Ingatan Cepat
                </h3>

                {activeMemories.length > 0 ? (
                  <ul className="mt-2.5 space-y-1.5">
                    {activeMemories.slice(0, 3).map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center gap-2 rounded-xl bg-[#FFF6FA] px-3 py-2 text-xs font-semibold text-[#2A3142]"
                      >
                        <button
                          type="button"
                          data-sound="check"
                          onClick={() => {
                            setMemories((prev) =>
                              prev.map((m) =>
                                m.id === item.id ? { ...m, done: true } : m
                              )
                            );
                            triggerPopup({
                              title: "Ingatan Beres!",
                              message: `"${item.text}" ditandai selesai.`,
                              tone: "pink",
                            });
                          }}
                          aria-label="Selesaikan ingatan"
                          className="h-4 w-4 shrink-0 rounded-full border-2 border-[#EC4899] bg-white hover:bg-[#FF8FB7]"
                        />
                        <span className="truncate">{item.text}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs leading-relaxed text-[#6E5D6A]">
                    Belum ada titipan ingatan. Catat posisi kunci, dompet, atau
                    hal kecil yang baru kepikiran.
                  </p>
                )}
              </div>

              <Link
                href="/ingatan"
                className="mt-4 flex min-h-[40px] items-center justify-center rounded-full bg-gradient-to-r from-[#FF8FB7] to-[#F472B6] px-4 text-xs font-bold text-white shadow-xs transition hover:brightness-105"
              >
                + Titip Ingatan Baru
              </Link>
            </div>

            <div className="animate-soft-enter flex flex-col justify-between rounded-[26px] border-2 border-[#9CCBF4] bg-gradient-to-br from-[#EDF6FF] to-white p-4 shadow-[0_8px_24px_rgba(92,164,234,0.12)]">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="rounded-full bg-[#5CA4EA] px-3 py-0.5 text-[11px] font-bold text-white">
                    {dailyTarget.lowEnergy ? "Mode Hemat Energi" : "Target Harian"}
                  </span>
                  <Link
                    href="/target"
                    className="text-xs font-bold text-[#2563EB] hover:underline"
                  >
                    Atur →
                  </Link>
                </div>

                <h3 className="font-display text-lg font-bold text-[#2A3142]">
                  Target Santai Hari Ini
                </h3>

                <div className="mt-2.5 rounded-2xl border border-[#B9DCF8] bg-white p-3">
                  {dailyTarget.text ? (
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        data-sound="check"
                        onClick={() => {
                          const nextDone = !dailyTarget.done;
                          setDailyTarget({
                            ...dailyTarget,
                            done: nextDone,
                          });
                          if (nextDone) {
                            triggerPopup({
                              title: "Target Hari Ini Kelar!",
                              message: `Keren! "${dailyTarget.text}" berhasil selesai.`,
                              tone: "celebrate",
                              celebrate: true,
                            });
                          }
                        }}
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 ${
                          dailyTarget.done
                            ? "border-[#5CA4EA] bg-[#5CA4EA] text-white"
                            : "border-[#94C2EC] bg-white"
                        }`}
                      >
                        {dailyTarget.done && "✓"}
                      </button>
                      <span
                        className={`text-sm font-bold ${
                          dailyTarget.done
                            ? "text-[#7A8499] line-through"
                            : "text-[#2A3142]"
                        }`}
                      >
                        {dailyTarget.text}
                      </span>
                    </div>
                  ) : (
                    <p className="text-xs font-medium text-[#5C667E]">
                      Belum ada target hari ini. Pasang 1 target ringan biar
                      gak terbebani.
                    </p>
                  )}
                </div>
              </div>

              <Link
                href="/target"
                className="mt-4 flex min-h-[40px] items-center justify-center rounded-full bg-[#5CA4EA] px-4 text-xs font-bold text-white shadow-xs transition hover:bg-[#4692DF]"
              >
                {dailyTarget.text ? "Edit Target" : "Pasang 1 Target"}
              </Link>
            </div>
          </div>

          <section className="rounded-[26px] border-2 border-[#F5D0DF] bg-white/95 p-4 shadow-[0_8px_24px_rgba(244,114,182,0.08)]">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-[#2A3142]">
                  Brankas Anti-Kelelep ({activeVault.length})
                </h3>
                <p className="text-xs text-[#6E5D6A]">
                  Potongan chat penting, resep, modul & link tersimpan
                </p>
              </div>
              <Link
                href="/brankas"
                className="rounded-full bg-[#FDE4EC] px-3.5 py-1.5 text-xs font-bold text-[#B82E62] transition hover:bg-[#F9C8D9]"
              >
                Buka Brankas →
              </Link>
            </div>

            {filteredVaultPreview.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {filteredVaultPreview.map((item) => (
                  <Link
                    key={item.id}
                    href="/brankas"
                    className="flex flex-col justify-between rounded-2xl border border-[#F5D0DF] bg-[#FFF8FB] p-3 transition hover:border-[#5CA4EA]"
                  >
                    <div>
                      <span className="inline-block rounded-full bg-[#DCEEFF] px-2.5 py-0.5 text-[10px] font-bold text-[#245482]">
                        {item.tag}
                      </span>
                      <h4 className="mt-2 line-clamp-1 text-xs font-bold text-[#2A3142]">
                        {item.title}
                      </h4>
                      <p className="mt-1 line-clamp-2 text-[11px] text-[#635660]">
                        {item.content}
                      </p>
                    </div>
                    <span className="mt-2.5 inline-block rounded-full bg-[#FF8FB7] px-3 py-1 text-center text-[11px] font-bold text-white">
                      Lihat Detail
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#F3C6D7] bg-[#FFF8FB] p-4 text-center text-xs font-medium text-[#7A6271]">
                {quickSearch
                  ? "Tidak ada catatan brankas yang cocok dengan pencarian."
                  : "Brankas masih kosong. Simpan pesan penting biar gak tenggelam di grup chat!"}
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-5">
          <section className="rounded-[26px] border-2 border-[#F8BBD0] bg-white p-4 shadow-[0_8px_24px_rgba(244,114,182,0.12)]">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#2A3142]">
                Pengingat Berangkat
              </h3>
              <Link
                href="/ceklis"
                className="text-xs font-bold text-[#EC4899] hover:underline"
              >
                + Atur
              </Link>
            </div>

            <div className="space-y-2">
              {reminders.slice(0, 3).map((rem) => (
                <div
                  key={rem.id}
                  className={`flex items-center justify-between rounded-2xl p-3 transition ${
                    rem.enabled
                      ? "bg-gradient-to-r from-[#FF8FB7] to-[#F472B6] text-white shadow-xs"
                      : "border border-[#F0E4EA] bg-[#FAF6F8] text-[#5C5058]"
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <span className="font-display text-base font-bold">
                      {rem.time}
                    </span>
                    <p className="truncate text-xs font-semibold opacity-95">
                      {rem.label}
                    </p>
                  </div>
                  <button
                    type="button"
                    data-sound="check"
                    onClick={() => toggleReminder(rem.id)}
                    className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                      rem.enabled
                        ? "bg-white text-[#C9366E]"
                        : "bg-[#E2D6DC] text-[#4D4249]"
                    }`}
                  >
                    {rem.enabled ? "AKTIF" : "MATI"}
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-[26px] border-2 border-[#9CCBF4] bg-white p-4 shadow-[0_8px_24px_rgba(92,164,234,0.12)]">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-[#2A3142]">
                  Cek Sebelum Cabut
                </h3>
                <p className="text-[11px] font-semibold text-[#5C667E]">
                  Keluar Rumah: {keluarSafeCount}/{keluarRumahList.length} aman
                </p>
              </div>
              <Link
                href="/ceklis"
                className="rounded-full bg-[#DCEEFF] px-2.5 py-1 text-[11px] font-bold text-[#245482]"
              >
                Semua
              </Link>
            </div>

            <div className="space-y-2">
              {keluarRumahList.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  data-sound="check"
                  onClick={() => toggleKeluarItem(item.id)}
                  className={`flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition ${
                    item.checked
                      ? "border-[#9CCBF4] bg-[#EDF6FF] text-[#22517D]"
                      : "border-[#FAD2E1] bg-[#FFF7FA] text-[#2A3142] hover:border-[#EC4899]"
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                      item.checked
                        ? "animate-pop-check bg-[#5CA4EA] text-white"
                        : "bg-[#FF8FB7] text-white"
                    }`}
                  >
                    {item.checked ? "✓" : "!"}
                  </span>
                  <span className="truncate text-xs font-bold">
                    {item.label}
                  </span>
                </button>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </main>
  );
}