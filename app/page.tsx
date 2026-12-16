"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import BottomNav from "@/components/BottomNav";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import {
  ContextFocus,
  DailyTarget,
  DEFAULT_CHECKLISTS,
  MemoryItem,
  SituationChecklists,
  VaultItem,
} from "@/types/catet";

export default function DashboardPage() {
  const [todayLabel, setTodayLabel] = useState("");

  const [contextFocus, , contextReady] = useLocalStorage<ContextFocus>(
    "catet:context-focus:v1",
    { text: "", updatedAt: null }
  );

  const [memories, , memoriesReady] = useLocalStorage<MemoryItem[]>(
    "catet:memory-drop:v1",
    []
  );

  const [dailyTarget, , targetReady] = useLocalStorage<DailyTarget>(
    "catet:daily-target:v1",
    { dateKey: "1970-01-01", text: "", done: false, lowEnergy: false }
  );

  const [checklists, , checklistsReady] = useLocalStorage<SituationChecklists>(
    "catet:quick-checklist:v1",
    DEFAULT_CHECKLISTS
  );

  const [vaultItems, , vaultReady] = useLocalStorage<VaultItem[]>(
    "catet:anti-sink-vault:v1",
    []
  );

  useEffect(() => {
    setTodayLabel(
      new Date().toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
      })
    );
  }, []);

  const isHydrated =
    contextReady &&
    memoriesReady &&
    targetReady &&
    checklistsReady &&
    vaultReady;

  const activeMemoriesCount = memories.filter((m) => !m.done).length;
  const activeVaultCount = vaultItems.filter((v) => !v.archived).length;
  const totalChecklistItems = Object.values(checklists).reduce(
    (sum, list) => sum + list.length,
    0
  );

  return (
    <main className="mx-auto min-h-dvh w-full max-w-md px-4 pb-24 pt-6">
      <header className="mb-5 flex items-center justify-between gap-3 px-1">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#2A3142]">
            catet gak sih<span className="text-[#E66C96]">?</span>
          </h1>
          <p className="text-xs font-medium text-[#636E88]">
            {todayLabel || "Dashboard pengingat harian"}
          </p>
        </div>

        <span className="rounded-full border border-[#F5C6D6] bg-white/90 px-3 py-1 text-[11px] font-semibold text-[#7A445A] shadow-2xs">
          Tersimpan Lokal
        </span>
      </header>

      <div
        className={`space-y-4 transition-opacity duration-300 ${
          isHydrated ? "opacity-100" : "opacity-80"
        }`}
      >
        {/* Kartu Ringkasan Fokus Saat Ini */}
        <Link
          href="/fokus"
          className="animate-soft-enter block rounded-3xl border border-[#B9DCF8] bg-gradient-to-br from-[#E3F1FC] via-[#EEF6FD] to-[#FDE4EC] p-4 shadow-sm transition hover:brightness-[0.99] active:scale-[0.99]"
        >
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#3F6388]">
              Lagi Ngapain Sekarang?
            </span>
            <span className="rounded-full bg-white/85 px-2.5 py-0.5 text-[11px] font-semibold text-[#2A3142]">
              Buka →
            </span>
          </div>

          <p className="text-[15px] font-bold leading-snug text-[#2A3142]">
            {contextFocus.text
              ? contextFocus.text
              : "Belum ada fokus dipasang — ketuk buat isi"}
          </p>
          {contextFocus.updatedAt && (
            <p className="mt-1 text-[11px] text-[#5F6B85]">
              Dipasang pukul {contextFocus.updatedAt}
            </p>
          )}
        </Link>

        {/* Grid Menu Fitur Utama */}
        <div>
          <h2 className="mb-2.5 px-1 font-display text-sm font-semibold text-[#4D566E]">
            Pilih Fitur
          </h2>

          <div className="grid grid-cols-2 gap-3">
            <Link
              href="/ingatan"
              className="animate-soft-enter flex flex-col justify-between rounded-3xl border border-[#F5C6D6] bg-white p-4 shadow-sm transition hover:border-[#EE9EB9] active:scale-[0.98]"
            >
              <div>
                <span className="inline-block rounded-full bg-[#FDE4EC] px-2.5 py-0.5 text-[11px] font-bold text-[#9A3256]">
                  {activeMemoriesCount} aktif
                </span>
                <h3 className="mt-2.5 font-display text-base font-semibold leading-tight text-[#3B2D38]">
                  Titip Ingatan Cepat
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#6E5D6A]">
                  Catat hal kecil atau posisi barang baru kepikiran
                </p>
              </div>
              <span className="mt-3 text-xs font-bold text-[#B8456E]">
                Catat sekarang →
              </span>
            </Link>

            <Link
              href="/target"
              className="animate-soft-enter flex flex-col justify-between rounded-3xl border border-[#C7E2FA] bg-[#F5FAFF] p-4 shadow-sm transition hover:border-[#94C9F5] active:scale-[0.98]"
            >
              <div>
                <span className="inline-block rounded-full bg-[#DCEBFA] px-2.5 py-0.5 text-[11px] font-bold text-[#25507A]">
                  {dailyTarget.done
                    ? "Selesai"
                    : dailyTarget.lowEnergy
                      ? "Hemat Energi"
                      : "1 Target"}
                </span>
                <h3 className="mt-2.5 font-display text-base font-semibold leading-tight text-[#2A3142]">
                  Target Santai Hari Ini
                </h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#5C667E]">
                  {dailyTarget.text
                    ? dailyTarget.text
                    : "Pasang 1 target ringan tanpa tekanan"}
                </p>
              </div>
              <span className="mt-3 text-xs font-bold text-[#2D6296]">
                Atur target →
              </span>
            </Link>

            <Link
              href="/ceklis"
              className="animate-soft-enter flex flex-col justify-between rounded-3xl border border-[#C7E2FA] bg-white p-4 shadow-sm transition hover:border-[#94C9F5] active:scale-[0.98]"
            >
              <div>
                <span className="inline-block rounded-full bg-[#E3F1FC] px-2.5 py-0.5 text-[11px] font-bold text-[#28547D]">
                  {totalChecklistItems} item
                </span>
                <h3 className="mt-2.5 font-display text-base font-semibold leading-tight text-[#2A3142]">
                  Cek Kilat Sebelum Cabut
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#606B85]">
                  Ceklis keluar rumah, mau tidur, atau berangkat
                </p>
              </div>
              <span className="mt-3 text-xs font-bold text-[#2D6296]">
                Cek barang →
              </span>
            </Link>

            <Link
              href="/fokus"
              className="animate-soft-enter flex flex-col justify-between rounded-3xl border border-[#F5C6D6] bg-[#FFF7FA] p-4 shadow-sm transition hover:border-[#EE9EB9] active:scale-[0.98]"
            >
              <div>
                <span className="inline-block rounded-full bg-[#FDE4EC] px-2.5 py-0.5 text-[11px] font-bold text-[#9A3256]">
                  {contextFocus.text ? "Terpasang" : "Kosong"}
                </span>
                <h3 className="mt-2.5 font-display text-base font-semibold leading-tight text-[#3B2D38]">
                  Jangkar Fokus
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#6E5D6A]">
                  Edit cepat aktivitas biar gak gampang terdistraksi
                </p>
              </div>
              <span className="mt-3 text-xs font-bold text-[#B8456E]">
                Ubah fokus →
              </span>
            </Link>
          </div>
        </div>

        {/* Kartu Lebar Penuh untuk Brankas Anti-Kelelep */}
        <Link
          href="/brankas"
          className="animate-soft-enter flex items-center justify-between gap-3 rounded-3xl border border-[#F4C4D5] bg-gradient-to-r from-[#FFF5F8] to-[#F4F9FE] p-4 shadow-sm transition hover:border-[#EA9AB6] active:scale-[0.99]"
        >
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display text-base font-semibold text-[#2A3142]">
                Brankas Anti-Kelelep
              </h3>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#8E3556] shadow-2xs">
                {activeVaultCount} tersimpan
              </span>
            </div>
            <p className="mt-1 text-xs text-[#615763]">
              Simpan potongan chat, resep, modul kuliah, atau link penting
            </p>
          </div>

          <span className="shrink-0 rounded-2xl bg-[#CFE7FA] px-3 py-2 text-xs font-bold text-[#2A3142]">
            Buka
          </span>
        </Link>
      </div>

      <BottomNav />
    </main>
  );
}