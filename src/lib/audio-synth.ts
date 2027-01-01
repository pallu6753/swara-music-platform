// Shared Warm Acoustic Audio Engine for Swara (Academy, Create Studio, Games).
// Uses layered sine + triangle harmonic overtones, low-pass filtering, ADSR envelopes,
// subtle delay/reverb tail, click-free fade-outs, and a continuous Sa-Pa-Sa Tanpura drone.

export type ToneOptions = {
  durationSec?: number;
  volume?: number;
  attackSec?: number;
  decaySec?: number;
  sustainLevel?: number;
  releaseSec?: number;
  cutoffHz?: number;
  delayStartSec?: number;
};

const NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] as const;

const FLAT_TO_SHARP: Record<string, string> = {
  Db: "C#",
  Eb: "D#",
  Gb: "F#",
  Ab: "G#",
  Bb: "A#",
};

let sharedCtx: AudioContext | null = null;
let masterFilter: BiquadFilterNode | null = null;
let masterGain: GainNode | null = null;
let droneNodes: {
  gain: GainNode;
  oscs: OscillatorNode[];
  lfo: OscillatorNode;
} | null = null;

export function getAudioContext(): AudioContext {
  if (typeof window === "undefined") {
    throw new Error("Web Audio API is only available in the browser");
  }
  if (!sharedCtx) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sharedCtx = new AudioCtx();

    masterGain = sharedCtx.createGain();
    masterGain.gain.setValueAtTime(0.85, sharedCtx.currentTime);

    masterFilter = sharedCtx.createBiquadFilter();
    masterFilter.type = "lowpass";
    masterFilter.frequency.setValueAtTime(1850, sharedCtx.currentTime);
    masterFilter.Q.setValueAtTime(0.7, sharedCtx.currentTime);

    // Subtle warm delay/reverb tail
    const delay = sharedCtx.createDelay(0.5);
    delay.delayTime.setValueAtTime(0.14, sharedCtx.currentTime);
    const feedback = sharedCtx.createGain();
    feedback.gain.setValueAtTime(0.18, sharedCtx.currentTime);
    const wetFilter = sharedCtx.createBiquadFilter();
    wetFilter.type = "lowpass";
    wetFilter.frequency.setValueAtTime(1200, sharedCtx.currentTime);
    const wetGain = sharedCtx.createGain();
    wetGain.gain.setValueAtTime(0.22, sharedCtx.currentTime);

    masterFilter.connect(masterGain);
    masterFilter.connect(delay);
    delay.connect(wetFilter);
    wetFilter.connect(feedback);
    feedback.connect(delay);
    wetFilter.connect(wetGain);
    wetGain.connect(masterGain);

    masterGain.connect(sharedCtx.destination);
  }
  if (sharedCtx.state === "suspended") {
    void sharedCtx.resume();
  }
  return sharedCtx;
}

export function noteNameToFreq(note: string): number {
  const match = /^([A-Ga-g])([#b]?)(-?\d)$/.exec(note.trim());
  if (!match) return 261.63; // C4 fallback
  const letter = match[1].toUpperCase();
  const accidental = match[2];
  const octave = Number(match[3]);
  const raw = `${letter}${accidental}`;
  const canonical = FLAT_TO_SHARP[raw] ?? raw;
  const semitone = NOTE_NAMES.indexOf(canonical as (typeof NOTE_NAMES)[number]);
  if (semitone === -1) return 261.63;
  const midi = (octave + 1) * 12 + semitone;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function playWarmTone(freqHz: number, opts: ToneOptions = {}): void {
  const ctx = getAudioContext();
  if (!masterFilter) return;

  const {
    durationSec = 0.85,
    volume = 0.24,
    attackSec = 0.025,
    decaySec = 0.14,
    sustainLevel = 0.55,
    releaseSec = 0.28,
    cutoffHz = 1800,
    delayStartSec = 0,
  } = opts;

  const start = ctx.currentTime + delayStartSec;
  const holdEnd = start + Math.max(attackSec + decaySec, durationSec);
  const stopAt = holdEnd + releaseSec;

  const voiceFilter = ctx.createBiquadFilter();
  voiceFilter.type = "lowpass";
  voiceFilter.frequency.setValueAtTime(cutoffHz, start);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, start);
  env.gain.exponentialRampToValueAtTime(Math.max(0.001, volume), start + attackSec);
  env.gain.exponentialRampToValueAtTime(
    Math.max(0.0005, volume * sustainLevel),
    start + attackSec + decaySec,
  );
  env.gain.setValueAtTime(Math.max(0.0005, volume * sustainLevel), holdEnd);
  env.gain.exponentialRampToValueAtTime(0.0001, stopAt);

  // Fundamental warm sine
  const oscFundamental = ctx.createOscillator();
  oscFundamental.type = "sine";
  oscFundamental.frequency.setValueAtTime(freqHz, start);

  // Soft harmonic overtone (triangle at 2x frequency, subtle level)
  const oscHarmonic = ctx.createOscillator();
  oscHarmonic.type = "triangle";
  oscHarmonic.frequency.setValueAtTime(freqHz * 2, start);
  const harmonicGain = ctx.createGain();
  harmonicGain.gain.setValueAtTime(0.18, start);

  // Slight sub-detuned shimmer for acoustic richness
  const oscBody = ctx.createOscillator();
  oscBody.type = "sine";
  oscBody.frequency.setValueAtTime(freqHz * 1.002, start);
  const bodyGain = ctx.createGain();
  bodyGain.gain.setValueAtTime(0.28, start);

  oscFundamental.connect(voiceFilter);
  oscHarmonic.connect(harmonicGain);
  harmonicGain.connect(voiceFilter);
  oscBody.connect(bodyGain);
  bodyGain.connect(voiceFilter);

  voiceFilter.connect(env);
  env.connect(masterFilter);

  oscFundamental.start(start);
  oscHarmonic.start(start);
  oscBody.start(start);

  oscFundamental.stop(stopAt + 0.02);
  oscHarmonic.stop(stopAt + 0.02);
  oscBody.stop(stopAt + 0.02);
}

export function playNote(noteName: string, opts?: ToneOptions): void {
  playWarmTone(noteNameToFreq(noteName), opts);
}

const CHORD_INTERVALS: Record<string, number[]> = {
  maj: [0, 4, 7, 12],
  "": [0, 4, 7, 12],
  m: [0, 3, 7, 12],
  min: [0, 3, 7, 12],
  "7": [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  m7: [0, 3, 7, 10],
  sus2: [0, 2, 7, 12],
  sus4: [0, 5, 7, 12],
  dim: [0, 3, 6, 12],
  add9: [0, 4, 7, 14],
};

export function chordSymbolToMidiNotes(symbol: string, baseOctave = 4): number[] {
  const cleaned = symbol.trim().split("/")[0];
  const m = /^([A-Ga-g])([#b]?)(.*)$/.exec(cleaned);
  if (!m) return [60, 64, 67, 72];
  const rootRaw = `${m[1].toUpperCase()}${m[2]}`;
  const canonical = FLAT_TO_SHARP[rootRaw] ?? rootRaw;
  const idx = NOTE_NAMES.indexOf(canonical as (typeof NOTE_NAMES)[number]);
  const rootMidi = (baseOctave + 1) * 12 + (idx >= 0 ? idx : 0);
  const quality = (m[3] || "").toLowerCase();
  const intervals = CHORD_INTERVALS[quality] ?? CHORD_INTERVALS[""];
  return intervals.map((step) => rootMidi + step);
}

export function playChord(symbol: string, durationSec = 1.4): void {
  const notes = chordSymbolToMidiNotes(symbol, 3);
  notes.forEach((midi, i) => {
    playWarmTone(midiToFreq(midi), {
      durationSec,
      volume: 0.14,
      attackSec: 0.03,
      releaseSec: 0.45,
      cutoffHz: 1650,
      delayStartSec: i * 0.035,
    });
  });
}

export function startTanpuraDrone(rootSaHz = 130.81): void {
  const ctx = getAudioContext();
  if (!masterFilter) return;
  if (droneNodes) stopTanpuraDrone();

  const now = ctx.currentTime;
  const droneGain = ctx.createGain();
  droneGain.gain.setValueAtTime(0.0001, now);
  droneGain.gain.exponentialRampToValueAtTime(0.11, now + 0.6);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(950, now);

  // Sa (low), Pa (5th), Sa (mid), Sa (shimmer)
  const ratios = [1, 1.498, 2, 2.004];
  const types: OscillatorType[] = ["sawtooth", "triangle", "sine", "sine"];
  const oscs: OscillatorNode[] = [];

  ratios.forEach((ratio, idx) => {
    const osc = ctx.createOscillator();
    osc.type = types[idx];
    osc.frequency.setValueAtTime(rootSaHz * ratio, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(idx === 0 ? 0.28 : 0.24, now);
    osc.connect(g);
    g.connect(filter);
    osc.start(now);
    oscs.push(osc);
  });

  // Gentle organic modulation
  const lfo = ctx.createOscillator();
  lfo.type = "sine";
  lfo.frequency.setValueAtTime(0.28, now);
  const lfoDepth = ctx.createGain();
  lfoDepth.gain.setValueAtTime(140, now);
  lfo.connect(lfoDepth);
  lfoDepth.connect(filter.frequency);
  lfo.start(now);

  filter.connect(droneGain);
  droneGain.connect(masterFilter);

  droneNodes = { gain: droneGain, oscs, lfo };
}

export function stopTanpuraDrone(): void {
  if (!droneNodes || !sharedCtx) return;
  const current = droneNodes;
  droneNodes = null;

  const now = sharedCtx.currentTime;
  try {
    current.gain.gain.cancelScheduledValues(now);
    current.gain.gain.setValueAtTime(Math.max(0.0002, current.gain.gain.value), now);
    current.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    current.oscs.forEach((osc) => osc.stop(now + 0.38));
    current.lfo.stop(now + 0.38);
  } catch {
    // Ignore already-stopped nodes
  }
}

export function isTanpuraDroneActive(): boolean {
  return droneNodes !== null;
}
