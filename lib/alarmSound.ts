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