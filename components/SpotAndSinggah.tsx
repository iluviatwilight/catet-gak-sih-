"use client";

import { FormEvent, useState } from "react";
import { triggerPopup } from "@/lib/feedback";
import { SinggahLog } from "@/types/catet";

interface SpotAndSinggahProps {
  spots: string[];
  onAddSpot: (spot: string) => void;
  onRemoveSpot: (spot: string) => void;
  singgahLogs: SinggahLog[];
  onAddSinggah: (entry: Omit<SinggahLog, "id" | "visitedAt">) => void;
  onDeleteSinggah: (id: string) => void;
}

export default function SpotAndSinggah({
  spots,
  onAddSpot,
  onRemoveSpot,
  singgahLogs,
  onAddSinggah,
  onDeleteSinggah,
}: SpotAndSinggahProps) {
  const [newSpot, setNewSpot] = useState("");
  const [place, setPlace] = useState("");
  const [note, setNote] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | undefined>(
    undefined
  );
  const [locLoading, setLocLoading] = useState(false);

  const handleAddSpotSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = newSpot.trim();
    if (!cleaned) return;
    onAddSpot(cleaned);
    setNewSpot("");
    triggerPopup({
      title: "Spot ditambahkan",
      message: cleaned,
      tone: "blue",
    });
  };

  const handleGrabCoords = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      triggerPopup({
        title: "Lokasi tidak tersedia",
        message: "Isi nama tempat atau jalan secara manual saja.",
        tone: "pink",
      });
      return;
    }

    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
        });
        setLocLoading(false);
        triggerPopup({
          title: "Titik lokasi diambil",
          tone: "blue",
        });
      },
      () => {
        setLocLoading(false);
        triggerPopup({
          title: "Izin lokasi dilewati",
          message: "Tetap bisa simpan nama tempat atau patokannya.",
          tone: "pink",
        });
      }
    );
  };

  const handleAddSinggahSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmedPlace = place.trim();
    if (!trimmedPlace) return;

    onAddSinggah({
      place: trimmedPlace,
      note: note.trim(),
      coords,
    });

    setPlace("");
    setNote("");
    setCoords(undefined);
    triggerPopup({
      title: "Jejak singgah dicatat",
      message: trimmedPlace,
      tone: "blue",
    });
  };

  return (
    <div className="space-y-5">
      {/* Bagian 1: Spot Ruangan di Rumah / Kosan */}
      <section className="rounded-[26px] border-2 border-[#F8BBD0] bg-white p-4 shadow-[0_8px_24px_rgba(244,114,182,0.08)] dark:border-[#3D2B3E] dark:bg-[#1E2132]">
        <div className="mb-3">
          <h2 className="font-display text-base font-bold text-[#2A3142] dark:text-[#F7F2F9]">
            Spot di rumah atau kosan
          </h2>
          <p className="text-xs text-[#6E5D6A] dark:text-[#B5A9BA]">
            Nggak perlu peta buat di dalam rumah—cukup daftar ruangan atau
            sudut yang biasa dipakai naruh barang.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {spots.map((spot) => (
            <span
              key={spot}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#F5D0DF] bg-[#FFF7FA] px-3 py-1.5 text-xs font-bold text-[#2A3142] dark:border-[#3D2B3E] dark:bg-[#26293D] dark:text-white"
            >
              <span>{spot}</span>
              {spots.length > 1 && (
                <button
                  type="button"
                  data-sound="delete"
                  onClick={() => onRemoveSpot(spot)}
                  aria-label={`Hapus spot ${spot}`}
                  className="text-[11px] text-[#8E7D87] hover:text-[#BE185D]"
                >
                  ×
                </button>
              )}
            </span>
          ))}
        </div>

        <form onSubmit={handleAddSpotSubmit} className="mt-3 flex gap-2">
          <input
            type="text"
            value={newSpot}
            onChange={(e) => setNewSpot(e.target.value)}
            placeholder="Tambah spot, misal: Ruang tamu, Laci, Lemari"
            className="min-h-[40px] flex-1 rounded-2xl border border-[#F5D0DF] bg-[#FFF8FB] px-3.5 text-xs font-medium text-[#2A3142] outline-none focus:border-[#EC4899] dark:border-[#4A354E] dark:bg-[#1A1D2B] dark:text-white"
          />
          <button
            type="submit"
            data-sound="save"
            disabled={!newSpot.trim()}
            className="min-h-[40px] rounded-2xl bg-[#EC4899] px-4 text-xs font-bold text-white disabled:opacity-45"
          >
            + Spot
          </button>
        </form>
      </section>

      {/* Bagian 2: Jejak Singgah / Luar Rumah */}
      <section className="rounded-[26px] border-2 border-[#9CCBF4] bg-white p-4 shadow-[0_8px_24px_rgba(92,164,234,0.1)] dark:border-[#2B3D56] dark:bg-[#1E2132]">
        <div className="mb-3">
          <h2 className="font-display text-base font-bold text-[#2A3142] dark:text-[#F7F2F9]">
            Jejak singgah & luar rumah
          </h2>
          <p className="text-xs text-[#5C667E] dark:text-[#B5A9BA]">
            Buat jalan, warung, kampus, atau titik singgah terakhir—bisa
            ditulis bebas atau ambil koordinat seperlunya.
          </p>
        </div>

        <form onSubmit={handleAddSinggahSubmit} className="space-y-2.5">
          <div className="flex gap-2">
            <input
              type="text"
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              placeholder="Tempat atau jalan terakhir singgah"
              className="min-h-[42px] flex-1 rounded-2xl border border-[#B9DCF8] bg-[#F7FBFF] px-3.5 text-xs font-semibold text-[#2A3142] outline-none focus:border-[#5CA4EA] dark:border-[#375070] dark:bg-[#1A1D2B] dark:text-white"
            />
            <button
              type="button"
              onClick={handleGrabCoords}
              disabled={locLoading}
              className="min-h-[42px] shrink-0 rounded-2xl border border-[#B9DCF8] bg-[#EEF7FF] px-3 text-xs font-bold text-[#245482] dark:border-[#2E4460] dark:bg-[#233147] dark:text-[#BAE0FF]"
            >
              {locLoading ? "Mengambil..." : "Ambil titik"}
            </button>
          </div>

          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Catatan singkat, misal: parkir deket pohon atau nitip apa"
            className="min-h-[40px] w-full rounded-2xl border border-[#B9DCF8] bg-[#F7FBFF] px-3.5 text-xs font-medium text-[#2A3142] outline-none focus:border-[#5CA4EA] dark:border-[#375070] dark:bg-[#1A1D2B] dark:text-white"
          />

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#5C667E] dark:text-[#B5A9BA]">
              {coords
                ? `Koordinat: ${coords.lat}, ${coords.lng}`
                : "Titik koordinat opsional"}
            </span>
            <button
              type="submit"
              data-sound="save"
              disabled={!place.trim()}
              className="min-h-[38px] rounded-2xl bg-[#5CA4EA] px-4 text-xs font-bold text-white disabled:opacity-45"
            >
              Catat singgah
            </button>
          </div>
        </form>

        {singgahLogs.length > 0 && (
          <ul className="mt-4 space-y-2">
            {singgahLogs.map((log) => (
              <li
                key={log.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-[#DCEBF9] bg-[#F5FAFF] px-3.5 py-2.5 text-xs dark:border-[#2E4460] dark:bg-[#223047]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#2A3142] dark:text-white">
                      {log.place}
                    </span>
                    <span className="text-[10px] text-[#6B768E] dark:text-[#B5A9BA]">
                      {log.visitedAt}
                    </span>
                  </div>
                  {log.note && (
                    <p className="mt-0.5 text-[#525D75] dark:text-[#C5D4E8]">
                      {log.note}
                    </p>
                  )}
                  {log.coords && (
                    <p className="mt-0.5 font-mono text-[10px] text-[#245482] dark:text-[#9CCBF4]">
                      {log.coords.lat}, {log.coords.lng}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  data-sound="delete"
                  onClick={() => onDeleteSinggah(log.id)}
                  className="text-[11px] font-bold text-[#8E7D87] hover:text-[#BE185D]"
                >
                  Hapus
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}