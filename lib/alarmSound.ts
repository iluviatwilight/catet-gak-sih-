"use client";

import { CustomAlarmAudio } from "@/types/catet";

const SOUND_STORAGE_KEY = "catet:sound-enabled:v1";
const CUSTOM_AUDIO_KEY = "catet:custom-alarms:v1";

let sharedCtx: AudioContext | null = null;
let activeCustomPlayer: HTMLAudioElement | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === "suspended") {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

export function unlockAudioContext(): void {
  getAudioContext();
}

export function getCustomAlarmAudios(): CustomAlarmAudio[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_AUDIO_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomAlarmAudio(item: CustomAlarmAudio): boolean {
  if (typeof window === "undefined") return false;
  try {
    const existing = getCustomAlarmAudios();
    const updated = [item, ...existing];
    window.localStorage.setItem(CUSTOM_AUDIO_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("catet:custom-audio-updated"));
    return true;
  } catch {
    return false;
  }
}

export function deleteCustomAlarmAudio(id: string): void {
  if (typeof window === "undefined") return;
  try {
    const updated = getCustomAlarmAudios().filter((a) => a.id !== id);
    window.localStorage.setItem(CUSTOM_AUDIO_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("catet:custom-audio-updated"));
  } catch {
  }
}

export function stopCustomAudioPlayback(): void {
  if (activeCustomPlayer) {
    try {
      activeCustomPlayer.pause();
      activeCustomPlayer.currentTime = 0;
    } catch {
    }
    activeCustomPlayer = null;
  }
}

export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(SOUND_STORAGE_KEY);
    return raw === null ? true : raw === "true";
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, String(enabled));
    window.dispatchEvent(
      new CustomEvent("catet:sound-setting", { detail: enabled })
    );
  } catch {
  }
}

export function playButtonPop(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.05);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  } catch {
  }
}

export function playCheckChime(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    [587.33, 880].forEach((freq, idx) => {
      const start = ctx.currentTime + idx * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.11, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.2);
    });
  } catch {
  }
}

export function playSaveSuccess(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const start = ctx.currentTime + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.1, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  } catch {
  }
}

export function playDeleteSwipe(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(430, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.09);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.07, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  } catch {
  }
}

export function playCelebrationFanfare(): void {
  if (!isSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    [523.25, 659.25, 783.99, 987.77, 1046.5].forEach((freq, idx) => {
      const start = ctx.currentTime + idx * 0.085;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.13, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  } catch {
  }
}

export function playPreAlertChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    [659.25, 783.99, 987.77].forEach((freq, idx) => {
      const start = ctx.currentTime + idx * 0.12;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.14, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.35);
    });
  } catch {
  }
}

export function playCustomAudioDataUrl(
  dataUrl: string,
  loop: boolean = false
): void {
  if (typeof window === "undefined" || !dataUrl) return;
  stopCustomAudioPlayback();
  try {
    const audio = new Audio(dataUrl);
    audio.loop = loop;
    activeCustomPlayer = audio;
    audio.play().catch(() => {});
  } catch {
  }
}

export function playAlarmMelody(
  ringtoneId: string = "pastel",
  loopCustom: boolean = false
): void {
  if (ringtoneId.startsWith("custom:")) {
    const customId = ringtoneId.replace("custom:", "");
    const found = getCustomAlarmAudios().find((item) => item.id === customId);
    if (found?.audioDataUrl) {
      playCustomAudioDataUrl(found.audioDataUrl, loopCustom);
      return;
    }
  }

  const ctx = getAudioContext();
  if (!ctx) return;

  const patterns: Record<
    string,
    { notes: number[]; step: number; wave: OscillatorType; peak: number }
  > = {
    pastel: {
      notes: [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5],
      step: 0.15,
      wave: "triangle",
      peak: 0.22,
    },
    calm: {
      notes: [392.0, 493.88, 587.33, 739.99, 880.0],
      step: 0.22,
      wave: "sine",
      peak: 0.2,
    },
    warm: {
      notes: [440.0, 554.37, 659.25, 880.0, 659.25],
      step: 0.18,
      wave: "triangle",
      peak: 0.2,
    },
  };

  const selected = patterns[ringtoneId] ?? patterns.pastel;

  try {
    selected.notes.forEach((freq, idx) => {
      const start = ctx.currentTime + idx * selected.step;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = selected.wave;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(selected.peak, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.4);
    });
  } catch {
  }
}

export function triggerAlarmVibration(): void {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate([300, 140, 300, 140, 480]);
    } catch {
    }
  }
}

export function speakAlarmText(text: string): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "id-ID";
    utterance.rate = 0.98;
    utterance.pitch = 1.02;
    window.speechSynthesis.speak(utterance);
  } catch {
  }
}

export function stopAlarmSpeech(): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
  }
}

export async function requestBrowserNotification(): Promise<NotificationPermission> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "denied";
  }
  if (Notification.permission === "granted") {
    return "granted";
  }
  return await Notification.requestPermission();
}

export function sendBrowserNotification(title: string, body: string): void {
  if (typeof window === "undefined" || !("Notification" in window)) return;
  if (Notification.permission === "granted") {
    try {
      new Notification(title, { body });
    } catch {
    }
  }
}