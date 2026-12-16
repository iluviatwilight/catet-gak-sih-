"use client";

import { ChangeEvent, useEffect, useRef, useState } from "react";
import {
  deleteCustomAlarmAudio,
  getCustomAlarmAudios,
  playCustomAudioDataUrl,
  saveCustomAlarmAudio,
  stopCustomAudioPlayback,
} from "@/lib/alarmSound";
import { triggerPopup } from "@/lib/feedback";
import { CustomAlarmAudio } from "@/types/catet";

interface CustomAudioStudioProps {
  onSelectRingtone?: (ringtoneId: string) => void;
  selectedRingtone?: string;
  compact?: boolean;
}

export default function CustomAudioStudio({
  onSelectRingtone,
  selectedRingtone,
  compact = false,
}: CustomAudioStudioProps) {
  const [recordings, setRecordings] = useState<CustomAlarmAudio[]>([]);
  const [customName, setCustomName] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [draftAudioUrl, setDraftAudioUrl] = useState<string | null>(null);
  const [draftSourceType, setDraftSourceType] = useState<
    "recorded" | "uploaded"
  >("recorded");
  const [micError, setMicError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setRecordings(getCustomAlarmAudios());
    const sync = () => setRecordings(getCustomAlarmAudios());
    window.addEventListener("catet:custom-audio-updated", sync);
    return () => window.removeEventListener("catet:custom-audio-updated", sync);
  }, []);

  const startRecording = async () => {
    setMicError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setMicError("Browser ini belum mendukung rekam suara langsung.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, {
          type: recorder.mimeType || "audio/webm",
        });
        stream.getTracks().forEach((track) => track.stop());

        const reader = new FileReader();
        reader.onloadend = () => {
          if (typeof reader.result === "string") {
            setDraftAudioUrl(reader.result);
            setDraftSourceType("recorded");
          }
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      setMicError("Izin mikrofon belum aktif atau diblokir browser.");
    }
  };

  const stopRecording = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 4 * 1024 * 1024) {
      triggerPopup({
        title: "File terlalu besar",
        message: "Pilih file audio di bawah 4 MB biar aman di browser.",
        tone: "pink",
      });
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setDraftAudioUrl(reader.result);
        setDraftSourceType("uploaded");
        if (!customName.trim()) {
          setCustomName(file.name.replace(/\.[^/.]+$/, ""));
        }
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleSaveDraft = () => {
    if (!draftAudioUrl) return;
    const finalName =
      customName.trim() ||
      (draftSourceType === "recorded"
        ? `Suaraku ${recordings.length + 1}`
        : `Audio ${recordings.length + 1}`);

    const newItem: CustomAlarmAudio = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: finalName,
      sourceType: draftSourceType,
      audioDataUrl: draftAudioUrl,
      createdAt: new Date().toISOString(),
    };

    const ok = saveCustomAlarmAudio(newItem);
    if (!ok) {
      triggerPopup({
        title: "Penyimpanan penuh",
        message: "Hapus salah satu rekaman lama dulu ya.",
        tone: "pink",
      });
      return;
    }

    setDraftAudioUrl(null);
    setCustomName("");
    if (onSelectRingtone) {
      onSelectRingtone(`custom:${newItem.id}`);
    }
    triggerPopup({
      title: "Suara alarm tersimpan",
      message: finalName,
      tone: "blue",
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {!isRecording ? (
          <button
            type="button"
            data-sound="none"
            onClick={startRecording}
            className="min-h-[38px] rounded-2xl bg-gradient-to-r from-[#FF8FB7] to-[#EC4899] px-4 text-xs font-bold text-white shadow-xs transition hover:brightness-105"
          >
            Rekam suara
          </button>
        ) : (
          <button
            type="button"
            data-sound="none"
            onClick={stopRecording}
            className="min-h-[38px] rounded-2xl bg-[#2A3142] px-4 text-xs font-bold text-white shadow-xs"
          >
            Stop rekaman
          </button>
        )}

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[38px] rounded-2xl border border-[#B9DCF8] bg-[#EEF7FF] px-4 text-xs font-bold text-[#245482] transition hover:bg-[#DCEEFF] dark:border-[#2E4460] dark:bg-[#233147] dark:text-[#BAE0FF]"
        >
          Upload file audio
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*"
          onChange={handleFileUpload}
          className="hidden"
        />
      </div>

      {micError && (
        <p className="text-xs font-medium text-[#C9366E] dark:text-[#FF9EC2]">
          {micError}
        </p>
      )}

      {draftAudioUrl && (
        <div className="space-y-2.5 rounded-2xl border border-[#FAD2E1] bg-[#FFF8FB] p-3 dark:border-[#3D2B3E] dark:bg-[#25283C]">
          <p className="text-xs font-bold text-[#2A3142] dark:text-white">
            Preview suara sebelum disimpan
          </p>
          <audio
            src={draftAudioUrl}
            controls
            className="h-9 w-full"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="Beri nama suara, misal: Alarm pagi aku"
              className="min-h-[38px] flex-1 rounded-xl border border-[#F3B5CC] bg-white px-3 text-xs font-medium text-[#2A3142] outline-none focus:border-[#EC4899] dark:border-[#4A354E] dark:bg-[#1A1D2B] dark:text-white"
            />
            <button
              type="button"
              data-sound="save"
              onClick={handleSaveDraft}
              className="min-h-[38px] rounded-xl bg-[#5CA4EA] px-3.5 text-xs font-bold text-white"
            >
              Simpan
            </button>
            <button
              type="button"
              onClick={() => {
                stopCustomAudioPlayback();
                setDraftAudioUrl(null);
              }}
              className="min-h-[38px] rounded-xl px-2.5 text-xs font-bold text-[#7A6271]"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {!compact && recordings.length > 0 && (
        <div className="space-y-1.5 pt-1">
          <p className="text-[11px] font-bold text-[#6E5D6A] dark:text-[#B5A9BA]">
            Suara tersimpan ({recordings.length})
          </p>
          {recordings.map((item) => {
            const ringtoneVal = `custom:${item.id}`;
            const isSelected = selectedRingtone === ringtoneVal;
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-[#F2DCE6] bg-[#FFFBFD] px-3 py-2 text-xs dark:border-[#3D2B3E] dark:bg-[#25283C]"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-[#2A3142] dark:text-white">
                    {item.name}
                  </p>
                  <p className="text-[10px] text-[#7A6271] dark:text-[#B5A9BA]">
                    {item.sourceType === "recorded"
                      ? "Rekaman mic"
                      : "File upload"}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    data-sound="none"
                    onClick={() => playCustomAudioDataUrl(item.audioDataUrl)}
                    className="rounded-xl bg-[#EEF7FF] px-2.5 py-1 text-[11px] font-bold text-[#245482] dark:bg-[#243248] dark:text-[#BAE0FF]"
                  >
                    Putar
                  </button>
                  {onSelectRingtone && (
                    <button
                      type="button"
                      onClick={() => onSelectRingtone(ringtoneVal)}
                      className={`rounded-xl px-2.5 py-1 text-[11px] font-bold ${
                        isSelected
                          ? "bg-[#EC4899] text-white"
                          : "bg-[#FDE4EC] text-[#B82E62] dark:bg-[#342336] dark:text-[#FF9EC2]"
                      }`}
                    >
                      {isSelected ? "Dipakai" : "Pakai"}
                    </button>
                  )}
                  <button
                    type="button"
                    data-sound="delete"
                    onClick={() => deleteCustomAlarmAudio(item.id)}
                    aria-label={`Hapus ${item.name}`}
                    className="rounded-xl px-2 py-1 text-[11px] font-bold text-[#8E7D87] hover:text-[#BE185D]"
                  >
                    Hapus
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}