"use client";

import ContextAnchor from "@/components/ContextAnchor";
import PageHeader from "@/components/PageHeader";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { ContextFocus } from "@/types/catet";

export default function FokusPage() {
  const [contextFocus, setContextFocus] = useLocalStorage<ContextFocus>(
    "catet:context-focus:v1",
    { text: "", updatedAt: null }
  );

  return (
    <main className="mx-auto w-full max-w-2xl px-4 pb-24 pt-5 lg:px-7 lg:pb-10 lg:pt-6">
      <PageHeader
        title="Jangkar Fokus"
        subtitle="Biar inget lagi ngerjain apa saat kebuka tab lain"
      />

      <ContextAnchor value={contextFocus} onChange={setContextFocus} />
    </main>
  );
}