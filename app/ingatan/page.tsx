"use client";

import { useState } from "react";
import MemoryDrop from "@/components/MemoryDrop";
import PageHeader from "@/components/PageHeader";
import SpotAndSinggah from "@/components/SpotAndSinggah";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { DEFAULT_SPOTS, MemoryItem, SinggahLog } from "@/types/catet";

function createId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function IngatanPage() {
  const [memories, setMemories] = useLocalStorage<MemoryItem[]>(
    "catet:memory-drop:v1",
    []
  );
  const [spots, setSpots] = useLocalStorage<string[]>(
    "catet:spots:v1",
    DEFAULT_SPOTS
  );
  const [selectedSpot, setSelectedSpot] = useState<string>(DEFAULT_SPOTS[0]);
  const [singgahLogs, setSinggahLogs] = useLocalStorage<SinggahLog[]>(
    "catet:singgah-logs:v1",
    []
  );

  const handleAdd = (text: string) => {
    setMemories((prev) => [
      {
        id: createId(),
        text,
        spot: selectedSpot,
        done: false,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const handleToggle = (id: string) => {
    setMemories((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, done: !item.done } : item
      )
    );
  };

  const handleDelete = (id: string) => {
    setMemories((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddSpot = (spot: string) => {
    if (spots.includes(spot)) return;
    setSpots((prev) => [...prev, spot]);
    setSelectedSpot(spot);
  };

  const handleRemoveSpot = (spot: string) => {
    const next = spots.filter((s) => s !== spot);
    setSpots(next);
    if (selectedSpot === spot && next[0]) {
      setSelectedSpot(next[0]);
    }
  };

  const handleAddSinggah = (entry: Omit<SinggahLog, "id" | "visitedAt">) => {
    const timeStr = new Date().toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
    setSinggahLogs((prev) => [
      {
        id: createId(),
        ...entry,
        visitedAt: timeStr,
      },
      ...prev,
    ]);
  };

  const handleDeleteSinggah = (id: string) => {
    setSinggahLogs((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <main className="mx-auto w-full max-w-2xl px-5 pb-24 pt-6 lg:px-8 lg:pb-12 lg:pt-7">
      <PageHeader
        title="Titip ingatan"
        subtitle="Catat posisi barang, spot ruangan, dan jejak singgah"
      />

      <div className="space-y-6">
        <div className="rounded-2xl border border-[#F5D0DF] bg-white p-3.5 dark:border-[#3D2B3E] dark:bg-[#1E2132]">
          <span className="mb-2 block text-[11px] font-bold text-[#6E5D6A] dark:text-[#B5A9BA]">
            Pilih spot buat ingatan berikutnya:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {spots.map((spot) => (
              <button
                key={spot}
                type="button"
                onClick={() => setSelectedSpot(spot)}
                className={`rounded-full px-3 py-1 text-xs font-bold ${
                  selectedSpot === spot
                    ? "bg-[#EC4899] text-white"
                    : "bg-[#FFF5F9] text-[#6E5D6A] dark:bg-[#26293D] dark:text-[#B5A9BA]"
                }`}
              >
                {spot}
              </button>
            ))}
          </div>
        </div>

        <MemoryDrop
          items={memories}
          onAdd={handleAdd}
          onToggle={handleToggle}
          onDelete={handleDelete}
        />

        <SpotAndSinggah
          spots={spots}
          onAddSpot={handleAddSpot}
          onRemoveSpot={handleRemoveSpot}
          singgahLogs={singgahLogs}
          onAddSinggah={handleAddSinggah}
          onDeleteSinggah={handleDeleteSinggah}
        />
      </div>
    </main>
  );
}