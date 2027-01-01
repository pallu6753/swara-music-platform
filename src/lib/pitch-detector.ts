// Shared browser Web Audio pitch detection (RMS noise gate + autocorrelation f0)
// Used by AI Vocal Coach (/academy) and Pitch Sniper (/games).

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] as const;

export type DetectedPitch = {
  hz: number;
  note: string; // e.g. "A4"
  noteName: string; // e.g. "A"
  octave: number;
  cents: number; // -50 to +50
  targetHz: number;
  midi: number;
  rms: number;
};

export function computeRms(buffer: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < buffer.length; i++) {
    sum += buffer[i] * buffer[i];
  }
  return Math.sqrt(sum / buffer.length);
}

/**
 * Autocorrelation fundamental frequency (f0) estimation with RMS noise gate.
 * Returns null when signal is below gate or pitch confidence is low.
 */
export function detectPitchHz(
  buffer: Float32Array,
  sampleRate: number,
  rmsThreshold = 0.014,
): { hz: number; rms: number } | null {
  const rms = computeRms(buffer);
  if (rms < rmsThreshold) return null;

  // Trim quiet leading/trailing edges to sharpen correlation peaks
  let start = 0;
  let end = buffer.length - 1;
  const trimThresh = 0.15;
  while (start < buffer.length / 2 && Math.abs(buffer[start]) < trimThresh * rms) start++;
  while (end > buffer.length / 2 && Math.abs(buffer[end]) < trimThresh * rms) end--;

  const len = end - start;
  if (len < 128) return null;

  const minLag = Math.max(20, Math.floor(sampleRate / 1100)); // ~1100 Hz max
  const maxLag = Math.min(len - 2, Math.floor(sampleRate / 65)); // ~65 Hz min

  let bestLag = -1;
  let bestCorr = 0;
  const corrs = new Float32Array(maxLag + 1);

  for (let lag = minLag; lag <= maxLag; lag++) {
    let sum = 0;
    let normA = 0;
    let normB = 0;
    for (let i = 0; i < len - lag; i++) {
      const a = buffer[start + i];
      const b = buffer[start + i + lag];
      sum += a * b;
      normA += a * a;
      normB += b * b;
    }
    const denom = Math.sqrt(normA * normB);
    const corr = denom > 0 ? sum / denom : 0;
    corrs[lag] = corr;
    if (corr > bestCorr) {
      bestCorr = corr;
      bestLag = lag;
    }
  }

  if (bestLag === -1 || bestCorr < 0.82) return null;

  // Parabolic interpolation around bestLag for sub-sample precision
  const prev = corrs[bestLag - 1] ?? bestCorr;
  const next = corrs[bestLag + 1] ?? bestCorr;
  const denom = 2 * (2 * bestCorr - prev - next);
  const shift = denom !== 0 ? (next - prev) / denom : 0;
  const refinedLag = bestLag + Math.max(-0.5, Math.min(0.5, shift));

  const hz = sampleRate / refinedLag;
  if (!Number.isFinite(hz) || hz < 65 || hz > 1100) return null;
  return { hz, rms };
}

export function freqToNoteInfo(hz: number, rms = 0): DetectedPitch {
  const midiFloat = 69 + 12 * Math.log2(hz / 440);
  const midi = Math.round(midiFloat);
  const cents = Math.round((midiFloat - midi) * 100);
  const noteIdx = ((midi % 12) + 12) % 12;
  const noteName = NOTE_NAMES[noteIdx];
  const octave = Math.floor(midi / 12) - 1;
  const targetHz = 440 * Math.pow(2, (midi - 69) / 12);
  return {
    hz,
    note: `${noteName}${octave}`,
    noteName,
    octave,
    cents,
    targetHz,
    midi,
    rms,
  };
}

export class PitchSmoother {
  private emaHz: number | null = null;
  constructor(private readonly alpha = 0.35) {}

  push(hz: number | null): number | null {
    if (hz === null) {
      return null;
    }
    if (this.emaHz === null || Math.abs(hz - this.emaHz) / this.emaHz > 0.25) {
      this.emaHz = hz;
    } else {
      this.emaHz = this.alpha * hz + (1 - this.alpha) * this.emaHz;
    }
    return this.emaHz;
  }

  reset() {
    this.emaHz = null;
  }
}

export function friendlyMicErrorMessage(err: unknown): string {
  if (err instanceof DOMException) {
    if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
      return "Microphone access was blocked. Allow microphone permission in your browser's address bar and try again.";
    }
    if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
      return "No microphone was detected on this device. Connect a mic or use the on-screen keyboard.";
    }
    if (err.name === "NotReadableError") {
      return "Your microphone is currently in use by another application.";
    }
  }
  return "Could not access microphone. Check browser audio permissions and try again.";
}
