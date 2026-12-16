"use client";

import BottomNav from "@/components/BottomNav";
import MemoryDrop from "@/components/MemoryDrop";
import PageHeader from "@/components/PageHeader";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { MemoryItem } from "@/types/catet";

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

  const handleAdd = (text: string) => {
    setMemories((prev) => [
      { id: createId(), text, done: false, createdAt: Date.now() },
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

  return (
    <main className="mx-auto min-h-dvh w-full max-w-md px-4 pb-24 pt-6">
      <PageHeader
        title="Titip Ingatan Cepat"
        subtitle="Tampung hal kecil sebelum keburu lupa"
      />

      <MemoryDrop
        items={memories}
        onAdd={handleAdd}
        onToggle={handleToggle}
        onDelete={handleDelete}
      />

      <BottomNav />
    </main>
  );
}