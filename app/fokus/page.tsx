"use client";

import BottomNav from "@/components/BottomNav";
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
    <main className="mx-auto min-h-dvh w-full max-w-md px-4 pb-24 pt-6">
      <PageHeader
        title="Jangkar Fokus"
        subtitle="Biar inget lagi ngerjain apa saat kebuka tab lain"
      />

      <ContextAnchor value={contextFocus} onChange={setContextFocus} />

      <div className="mt-4 rounded-2xl border border-[#DCEBFA] bg-white/80 p-3.5 text-xs leading-relaxed text-[#5C667E]">
        <p className="font-semibold text-[#2A3142]">Cara pakai cepat:</p>
        <p className="mt-1">
          Ketuk kotak teks di atas untuk langsung mengganti aktivitas. Tekan{" "}
          <span className="font-semibold">Enter</span> untuk menyimpan atau{" "}
          <span className="font-semibold">Esc</span> untuk membatalkan.
        </p>
      </div>

      <BottomNav />
    </main>
  );
}