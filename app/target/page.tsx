"use client";

import BottomNav from "@/components/BottomNav";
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
    <main className="mx-auto min-h-dvh w-full max-w-md px-4 pb-24 pt-6">
      <PageHeader
        title="Target Santai Hari Ini"
        subtitle="Satu langkah kecil tetap dihitung progres"
      />

      <DailyChillTarget value={dailyTarget} onChange={setDailyTarget} />

      <BottomNav />
    </main>
  );
}