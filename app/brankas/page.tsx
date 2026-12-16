"use client";

import AntiSinkVault from "@/components/AntiSinkVault";
import BottomNav from "@/components/BottomNav";
import PageHeader from "@/components/PageHeader";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { VaultItem, VaultTag } from "@/types/catet";

function createId(): string {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function BrankasPage() {
  const [vaultItems, setVaultItems] = useLocalStorage<VaultItem[]>(
    "catet:anti-sink-vault:v1",
    []
  );

  const handleAdd = (payload: {
    title: string;
    content: string;
    tag: VaultTag;
  }) => {
    setVaultItems((prev) => [
      {
        id: createId(),
        title: payload.title,
        content: payload.content,
        tag: payload.tag,
        archived: false,
        createdAt: Date.now(),
      },
      ...prev,
    ]);
  };

  const handleToggleArchive = (id: string) => {
    setVaultItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, archived: !item.archived } : item
      )
    );
  };

  const handleDelete = (id: string) => {
    setVaultItems((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <main className="mx-auto min-h-dvh w-full max-w-md px-4 pb-24 pt-6">
      <PageHeader
        title="Brankas Anti-Kelelep"
        subtitle="Simpan chat penting, resep, modul & link"
      />

      <AntiSinkVault
        items={vaultItems}
        onAdd={handleAdd}
        onToggleArchive={handleToggleArchive}
        onDelete={handleDelete}
      />

      <BottomNav />
    </main>
  );
}