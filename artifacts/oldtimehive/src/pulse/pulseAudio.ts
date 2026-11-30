import type { StrikeType } from "./types";

let sharedCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx || sharedCtx.state === "closed") {
    sharedCtx = new Ctor();
  }
  if (sharedCtx.state === "suspended") {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

export function triggerHapticPattern(pattern: number | number[]) {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(pattern);
    }
  } catch {}
}

export function playGhostMagneticSnap() {
  triggerHapticPattern([18, 28, 35]);
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(880, now + 0.085);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.12, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.15);
}

/**
 * Plays synthesized tactile audio + device vibration waveform for Hammer Drop / Slam,
 * Kiss, and Heart-Thump strikes.
 */
export function playStrikeEffect(strike: StrikeType) {
  const ctx = getCtx();
  const now = ctx ? ctx.currentTime : 0;

  if (strike === "slam") {
    triggerHapticPattern([80, 35, 95, 35, 130]);
    if (!ctx) return;
    // Heavy triple-impact sub-bass drop
    [0, 0.11, 0.22].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(145 - i * 18, now + offset);
      osc.frequency.exponentialRampToValueAtTime(34, now + offset + 0.24);
      gain.gain.setValueAtTime(0.45, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.3);
    });
    return;
  }

  if (strike === "kiss") {
    triggerHapticPattern([20, 40, 35, 30, 50]);
    if (!ctx) return;
    // Soft flutter rising into a crisp pop
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.22);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.27);
    return;
  }

  // Heart-Thump: authentic lub-dub double beat
  triggerHapticPattern([65, 110, 48]);
  if (!ctx) return;
  [
    { offset: 0, startFreq: 92, endFreq: 42, vol: 0.38 },
    { offset: 0.18, startFreq: 78, endFreq: 38, vol: 0.28 },
  ].forEach(beat => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(beat.startFreq, now + beat.offset);
    osc.frequency.exponentialRampToValueAtTime(beat.endFreq, now + beat.offset + 0.14);
    gain.gain.setValueAtTime(beat.vol, now + beat.offset);
    gain.gain.exponentialRampToValueAtTime(0.001, now + beat.offset + 0.17);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + beat.offset);
    osc.stop(now + beat.offset + 0.19);
  });
}

/**
 * Plays built-in synthesized meme/soundboard pads or a custom recorded 3s clip.
 */
export function playSoundboardPad(soundId: string, customAudioBase64?: string | null) {
  triggerHapticPattern(24);
  if (soundId === "custom-clip" && customAudioBase64) {
    try {
      const audio = new Audio(customAudioBase64.startsWith("data:") ? customAudioBase64 : `data:audio/webm;base64,${customAudioBase64}`);
      void audio.play().catch(() => {});
      return;
    } catch {}
  }

  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  if (soundId === "airhorn") {
    [440, 554.37, 659.25].forEach(freq => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq * 0.92, now);
      osc.frequency.linearRampToValueAtTime(freq, now + 0.04);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.setValueAtTime(0.11, now + 0.32);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.5);
    });
    return;
  }

  if (soundId === "vine-boom") {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(118, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.55);
    gain.gain.setValueAtTime(0.55, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.62);
    return;
  }

  if (soundId === "rimshot") {
    // Ba-dum-tss
    const hits = [
      { t: 0, f: 160, d: 0.08 },
      { t: 0.14, f: 120, d: 0.1 },
    ];
    hits.forEach(h => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(h.f, now + h.t);
      osc.frequency.exponentialRampToValueAtTime(55, now + h.t + h.d);
      gain.gain.setValueAtTime(0.32, now + h.t);
      gain.gain.exponentialRampToValueAtTime(0.001, now + h.t + h.d);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + h.t);
      osc.stop(now + h.t + h.d + 0.02);
    });
    const bufferSize = Math.floor(ctx.sampleRate * 0.25);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 5000;
    const ng = ctx.createGain();
    ng.gain.value = 0.22;
    noise.connect(hp);
    hp.connect(ng);
    ng.connect(ctx.destination);
    noise.start(now + 0.3);
    return;
  }

  if (soundId === "laser") {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.24);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.28);
    return;
  }

  // Hype chord rise
  [330, 440, 554.37, 659.25].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now + i * 0.045);
    gain.gain.setValueAtTime(0.16, now + i * 0.045);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + i * 0.045);
    osc.stop(now + i * 0.045 + 0.24);
  });
}

export function playWalkieChirp(type: "start" | "stop") {
  triggerHapticPattern(type === "start" ? 28 : 16);
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(type === "start" ? 740 : 620, now);
  osc.frequency.exponentialRampToValueAtTime(type === "start" ? 1040 : 420, now + 0.065);
  gain.gain.setValueAtTime(0.12, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.09);
}
