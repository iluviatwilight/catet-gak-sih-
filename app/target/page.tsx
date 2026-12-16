"use client";

import DailyChillTarget from "@/components/DailyChillTarget";
import PageHeader from "@/components/PageHeader";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { DailyTarget } from "@/types/catet";

export default function TargetPage() {
  const [dailyTarget, setDailyTarget] = useLocalStorage<DailyTarget>(
    "catet:daily-target:v1",
    { dateKey: "1970-01-01", text: "", done: false, lowEnergy: false }
  );

  return (
    <main className="mx-auto w-full max-w-2xl px-4 pb-24 pt-5 lg:px-7 lg:pb-10 lg:pt-6">
      <PageHeader
        title="Target Santai Hari Ini"
        subtitle="Satu langkah kecil tetap dihitung progres"
      />

      <DailyChillTarget value={dailyTarget} onChange={setDailyTarget} />
    </main>
  );
}