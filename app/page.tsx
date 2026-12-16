"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { triggerPopup } from "@/lib/feedback";
import {
  ContextFocus,
  DailyTarget,
  DEFAULT_CHECKLISTS,
  DEFAULT_REMINDERS,
  DepartureReminder,
  MemoryItem,
  normalizeReminder,
  SituationChecklists,
  VaultItem,
} from "@/types/catet";

function getShortCountdown(rem: DepartureReminder, now: Date): string {
  const activeTime = rem.snoozeTargetTime || rem.time;
  const [hStr, mStr] = activeTime.split(":");
  let candidate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    Number(hStr) || 0,
    Number(mStr) || 0,
    0
  );
  if (candidate.getTime() <= now.getTime()) {
    candidate = new Date(candidate.getTime() + 24 * 3600_000);
  }
  const diffSec = Math.max(
    0,
    Math.floor((candidate.getTime() - now.getTime()) / 1000)
  );
  const hours = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  if (hours > 0) return `${hours}j ${mins}m lagi`;
  if (mins > 0) return `${mins}m ${secs}d lagi`;
  return `${secs}d lagi`;
}

export default function DashboardPage() {
  const [todayLabel, setTodayLabel] = useState("");
  const [nowDate, setNowDate] = useState<Date | null>(null);
  const [quickSearch, setQuickSearch] = useState("");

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

  const [rawReminders, setReminders] = useLocalStorage<DepartureReminder[]>(
    "catet:reminders:v1",
    DEFAULT_REMINDERS
  );

  const reminders = rawReminders.map((r) => normalizeReminder(r));

  useEffect(() => {
    setTodayLabel(
      new Date().toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
      })
    );
    setNowDate(new Date());
    const timer = window.setInterval(() => setNowDate(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const syncChecklists = () => {
      try {
        const raw = window.localStorage.getItem("catet:quick-checklist:v1");
        if (raw) setChecklists(JSON.parse(raw));
      } catch {
        // Abaikan
      }
    };
    window.addEventListener("catet:checklists-updated", syncChecklists);
    return () =>
      window.removeEventListener("catet:checklists-updated", syncChecklists);
  }, [setChecklists]);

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
        title: "Semua aman",
        message: "Ceklis keluar rumah beres.",
        tone: "celebrate",
        celebrate: true,
      });
    }
  };

  const toggleReminder = (id: string) => {
    const found = reminders.find((r) => r.id === id);
    const nextState = found ? !found.enabled : true;

    setReminders((prev) =>
      prev.map((raw) => {
        const r = normalizeReminder(raw);
        return r.id === id
          ? {
              ...r,
              enabled: !r.enabled,
              lastTriggeredDate: null,
              lastPreAlertDate: null,
              snoozeTargetTime: null,
            }
          : r;
      })
    );

    window.setTimeout(() => {
      window.dispatchEvent(new Event("catet:reminders-updated"));
    }, 50);

    if (found) {
      triggerPopup({
        title: nextState
          ? `Alarm ${found.time} aktif`
          : `Alarm ${found.time} mati`,
        message: found.label,
        tone: nextState ? "pink" : "blue",
      });
    }
  };

  const testAlarmNow = (rem?: DepartureReminder) => {
    const targetRem = normalizeReminder(
      rem ??
        activeReminders[0] ?? {
          id: "preview",
          label: "Berangkat Kuliah / Kampus",
          time: "07:15",
          situation: "Keluar Rumah",
        }
    );
    window.dispatchEvent(
      new CustomEvent("catet:test-alarm", { detail: targetRem })
    );
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-5 pb-24 pt-6 lg:px-8 lg:pb-12 lg:pt-7">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="lg:hidden">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#2A3142] dark:text-[#F7F2F9]">
            catet gak sih<span className="text-[#EC4899]">?</span>
          </h1>
          <p className="text-xs font-medium text-[#7A6271] dark:text-[#B5A9BA]">
            {todayLabel || "Hari ini"}
          </p>
        </div>

        <div className="relative order-3 w-full sm:order-2 sm:flex-1 lg:max-w-md">
          <input
            type="search"
            value={quickSearch}
            onChange={(e) => setQuickSearch(e.target.value)}
            placeholder="Cari catatan di brankas, resep, atau link..."
            className="min-h-[44px] w-full rounded-full border-2 border-[#F5D0DF] bg-white pl-10 pr-4 text-sm font-medium text-[#2A3142] placeholder-[#9B8592] outline-none transition focus:border-[#EC4899] dark:border-[#3D2B3E] dark:bg-[#1E2132] dark:text-[#F7F2F9]"
          />
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-[#9B8592]">
            Q
          </span>
        </div>

        <div className="order-2 flex items-center gap-2 sm:order-3">
          <span className="hidden rounded-full border border-[#F5D0DF] bg-white px-3.5 py-2 text-xs font-semibold text-[#6E5665] dark:border-[#3D2B3E] dark:bg-[#1E2132] dark:text-[#C5B9CA] lg:inline-block">
            {todayLabel || "Hari ini"}
          </span>

          <button
            type="button"
            data-sound="none"
            onClick={() => testAlarmNow()}
            className="flex h-10 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#FF8FB7] to-[#F472B6] px-4 text-xs font-bold text-white shadow-[0_6px_16px_rgba(244,114,182,0.3)]"
          >
            <span>Alarm ({activeReminders.length})</span>
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_330px]">
        <div className="space-y-6">
          {/* Hero Fokus */}
          <section className="rounded-[30px] bg-gradient-to-r from-[#FF8BB5] via-[#F77EB0] to-[#8FBDF8] p-6 text-white shadow-[0_14px_32px_rgba(244,114,182,0.25)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-white/25 px-3 py-1 text-[11px] font-bold tracking-wide">
                LAGI NGAPAIN SEKARANG?
              </span>
              {contextFocus.updatedAt && (
                <span className="text-xs font-medium text-white/90">
                  Update {contextFocus.updatedAt}
                </span>
              )}
            </div>

            <h2 className="mt-3 font-display text-2xl font-bold leading-snug">
              {contextFocus.text
                ? contextFocus.text
                : "Belum ada fokus yang dipasang hari ini"}
            </h2>
            <p className="mt-1 text-xs font-medium text-white/90">
              Biar pas kebuka tab atau chat lain kamu langsung inget lagi
              ngerjain apa.
            </p>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link
                href="/fokus"
                className="inline-flex min-h-[38px] items-center rounded-full bg-white px-5 text-xs font-bold text-[#C9366E] shadow-xs"
              >
                {contextFocus.text ? "Ganti fokus" : "Pasang fokus sekarang"}
              </Link>
              <Link
                href="/ceklis"
                className="inline-flex min-h-[38px] items-center rounded-full border border-white/60 bg-white/20 px-4 text-xs font-bold text-white"
              >
                Cek barang cabut
              </Link>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* Titip Ingatan */}
            <div className="flex flex-col justify-between rounded-[26px] border-2 border-[#F8BBD0] bg-white p-5 shadow-[0_8px_24px_rgba(244,114,182,0.08)] dark:border-[#3D2B3E] dark:bg-[#1E2132]">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="rounded-full bg-[#FDE4EC] px-3 py-0.5 text-[11px] font-bold text-[#B82E62] dark:bg-[#342336] dark:text-[#FF9EC2]">
                    {activeMemories.length} ingatan aktif
                  </span>
                  <Link
                    href="/ingatan"
                    className="text-xs font-bold text-[#EC4899] hover:underline"
                  >
                    Lihat semua →
                  </Link>
                </div>

                <h3 className="font-display text-lg font-bold text-[#2A3142] dark:text-[#F7F2F9]">
                  Titip ingatan cepat
                </h3>

                {activeMemories.length > 0 ? (
                  <ul className="mt-3 space-y-2">
                    {activeMemories.slice(0, 3).map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center gap-2.5 rounded-xl bg-[#FFF6FA] px-3 py-2 text-xs font-semibold text-[#2A3142] dark:bg-[#272A3E] dark:text-[#F4EFF6]"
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
                          }}
                          aria-label="Selesaikan ingatan"
                          className="h-4 w-4 shrink-0 rounded-full border-2 border-[#EC4899] bg-white dark:bg-[#1A1D2B]"
                        />
                        <span className="truncate">{item.text}</span>
                        {item.spot && (
                          <span className="ml-auto shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-[#7A6271] dark:bg-[#1A1D2B]">
                            {item.spot}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2.5 text-xs leading-relaxed text-[#6E5D6A] dark:text-[#B5A9BA]">
                    Belum ada titipan. Catat posisi barang atau spot rumah
                    sebelum lupa.
                  </p>
                )}
              </div>

              <Link
                href="/ingatan"
                className="mt-5 flex min-h-[38px] items-center justify-center rounded-full bg-gradient-to-r from-[#FF8FB7] to-[#F472B6] px-4 text-xs font-bold text-white"
              >
                + Titip ingatan baru
              </Link>
            </div>

            {/* Target Santai */}
            <div className="flex flex-col justify-between rounded-[26px] border-2 border-[#9CCBF4] bg-gradient-to-br from-[#EDF6FF] to-white p-5 shadow-[0_8px_24px_rgba(92,164,234,0.1)] dark:border-[#2B3D56] dark:from-[#1D273B] dark:to-[#1E2132]">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="rounded-full bg-[#5CA4EA] px-3 py-0.5 text-[11px] font-bold text-white">
                    {dailyTarget.lowEnergy ? "Mode lowbat" : "Target harian"}
                  </span>
                  <Link
                    href="/target"
                    className="text-xs font-bold text-[#2563EB] hover:underline dark:text-[#7AB8F5]"
                  >
                    Atur →
                  </Link>
                </div>

                <h3 className="font-display text-lg font-bold text-[#2A3142] dark:text-[#F7F2F9]">
                  Target santai hari ini
                </h3>

                <div className="mt-3 rounded-2xl border border-[#B9DCF8] bg-white p-3.5 dark:border-[#2E4460] dark:bg-[#191C2B]">
                  {dailyTarget.text ? (
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        data-sound="check"
                        onClick={() => {
                          const nextDone = !dailyTarget.done;
                          setDailyTarget({ ...dailyTarget, done: nextDone });
                          if (nextDone) {
                            triggerPopup({
                              title: "Target hari ini kelar",
                              message: dailyTarget.text,
                              tone: "celebrate",
                              celebrate: true,
                            });
                          }
                        }}
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 text-xs ${
                          dailyTarget.done
                            ? "border-[#5CA4EA] bg-[#5CA4EA] text-white"
                            : "border-[#94C2EC] bg-white dark:bg-[#25283C]"
                        }`}
                      >
                        {dailyTarget.done && "✓"}
                      </button>
                      <span
                        className={`text-sm font-bold ${
                          dailyTarget.done
                            ? "text-[#7A8499] line-through"
                            : "text-[#2A3142] dark:text-[#F7F2F9]"
                        }`}
                      >
                        {dailyTarget.text}
                      </span>
                    </div>
                  ) : (
                    <p className="text-xs font-medium text-[#5C667E] dark:text-[#B5A9BA]">
                      Belum ada target hari ini. Pasang 1 target ringan biar
                      gak terbebani.
                    </p>
                  )}
                </div>
              </div>

              <Link
                href="/target"
                className="mt-5 flex min-h-[38px] items-center justify-center rounded-full bg-[#5CA4EA] px-4 text-xs font-bold text-white"
              >
                {dailyTarget.text ? "Edit target" : "Pasang 1 target"}
              </Link>
            </div>
          </div>

          {/* Brankas */}
          <section className="rounded-[26px] border-2 border-[#F5D0DF] bg-white/95 p-5 shadow-[0_8px_24px_rgba(244,114,182,0.08)] dark:border-[#3D2B3E] dark:bg-[#1E2132]/95">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-[#2A3142] dark:text-[#F7F2F9]">
                  Brankas catatan ({activeVault.length})
                </h3>
                <p className="text-xs text-[#6E5D6A] dark:text-[#B5A9BA]">
                  Potongan chat penting, resep, modul & link tersimpan
                </p>
              </div>
              <Link
                href="/brankas"
                className="rounded-full bg-[#FDE4EC] px-3.5 py-1.5 text-xs font-bold text-[#B82E62] dark:bg-[#342336] dark:text-[#FF9EC2]"
              >
                Buka brankas →
              </Link>
            </div>

            {filteredVaultPreview.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {filteredVaultPreview.map((item) => (
                  <Link
                    key={item.id}
                    href="/brankas"
                    className="rounded-2xl border border-[#F5D0DF] bg-[#FFF8FB] p-3.5 dark:border-[#3D2B3E] dark:bg-[#25283C]"
                  >
                    <span className="inline-block rounded-full bg-[#DCEEFF] px-2.5 py-0.5 text-[10px] font-bold text-[#245482] dark:bg-[#253650] dark:text-[#9CCBF4]">
                      {item.tag}
                    </span>
                    <h4 className="mt-2 line-clamp-1 text-xs font-bold text-[#2A3142] dark:text-[#F7F2F9]">
                      {item.title}
                    </h4>
                    <p className="mt-1 line-clamp-2 text-[11px] text-[#635660] dark:text-[#B5A9BA]">
                      {item.content}
                    </p>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#F3C6D7] bg-[#FFF8FB] p-4 text-center text-xs font-medium text-[#7A6271] dark:border-[#3D2B3E] dark:bg-[#25283C] dark:text-[#B5A9BA]">
                {quickSearch
                  ? "Gak ketemu catatan yang cocok."
                  : "Brankas masih kosong. Simpan pesan penting biar gak tenggelam di grup chat."}
              </div>
            )}
          </section>
        </div>

        {/* Kolom Kanan */}
        <aside className="space-y-6">
          <section className="rounded-[26px] border-2 border-[#F8BBD0] bg-white p-5 shadow-[0_8px_24px_rgba(244,114,182,0.1)] dark:border-[#3D2B3E] dark:bg-[#1E2132]">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#2A3142] dark:text-[#F7F2F9]">
                Pengingat berangkat
              </h3>
              <Link
                href="/ceklis"
                className="text-xs font-bold text-[#EC4899] hover:underline"
              >
                + Atur
              </Link>
            </div>

            <div className="space-y-2.5">
              {reminders.slice(0, 3).map((rem) => {
                const cd =
                  rem.enabled && nowDate ? getShortCountdown(rem, nowDate) : null;
                return (
                  <div
                    key={rem.id}
                    className={`rounded-2xl p-3.5 transition ${
                      rem.enabled
                        ? "bg-gradient-to-r from-[#FF8FB7] to-[#F472B6] text-white"
                        : "border border-[#F0E4EA] bg-[#FAF6F8] text-[#5C5058] dark:border-[#2F3346] dark:bg-[#25283C] dark:text-[#B5A9BA]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-display text-base font-bold">
                            {rem.snoozeTargetTime || rem.time}
                          </span>
                          {cd && (
                            <span className="rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-bold">
                              {cd}
                            </span>
                          )}
                        </div>
                        <p className="truncate text-xs font-medium opacity-95">
                          {rem.label}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          data-sound="none"
                          onClick={() => testAlarmNow(rem)}
                          className={`rounded-full px-2 py-1 text-[10px] font-bold ${
                            rem.enabled
                              ? "bg-white/25 text-white"
                              : "bg-white text-[#635660] dark:bg-[#1A1D2B]"
                          }`}
                        >
                          Tes
                        </button>
                        <button
                          type="button"
                          data-sound="check"
                          onClick={() => toggleReminder(rem.id)}
                          className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                            rem.enabled
                              ? "bg-white text-[#C9366E]"
                              : "bg-[#E2D6DC] text-[#4D4249] dark:bg-[#35394F] dark:text-[#B5A9BA]"
                          }`}
                        >
                          {rem.enabled ? "AKTIF" : "MATI"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-[26px] border-2 border-[#9CCBF4] bg-white p-5 shadow-[0_8px_24px_rgba(92,164,234,0.1)] dark:border-[#2B3D56] dark:bg-[#1E2132]">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-[#2A3142] dark:text-[#F7F2F9]">
                  Cek sebelum cabut
                </h3>
                <p className="text-[11px] font-semibold text-[#5C667E] dark:text-[#B5A9BA]">
                  Keluar Rumah: {keluarSafeCount}/{keluarRumahList.length} aman
                </p>
              </div>
              <Link
                href="/ceklis"
                className="rounded-full bg-[#DCEEFF] px-2.5 py-1 text-[11px] font-bold text-[#245482] dark:bg-[#253650] dark:text-[#9CCBF4]"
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
                  className={`flex w-full items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition ${
                    item.checked
                      ? "border-[#9CCBF4] bg-[#EDF6FF] text-[#22517D] dark:border-[#2E4460] dark:bg-[#223047] dark:text-[#BAE0FF]"
                      : "border-[#FAD2E1] bg-[#FFF7FA] text-[#2A3142] hover:border-[#EC4899] dark:border-[#3D2B3E] dark:bg-[#26293D] dark:text-[#F4EFF6]"
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 text-xs font-bold ${
                      item.checked
                        ? "border-[#5CA4EA] bg-[#5CA4EA] text-white"
                        : "border-[#F29EC0] bg-white dark:bg-[#1A1D2B]"
                    }`}
                  >
                    {item.checked ? "✓" : ""}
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