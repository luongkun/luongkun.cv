/**
 * Zero-dependency WebAudio micro-sound synthesizer (0 KB external audio assets).
 * Disabled by default to respect visitor focus; persisted in localStorage when toggled on.
 */

const STORAGE_KEY = 'luongkun-sound-enabled';

let audioCtx: AudioContext | null = null;
let enabled = true;

try {
  const stored = window.localStorage.getItem(STORAGE_KEY);
  enabled = stored === '0' ? false : true;
} catch {
  enabled = true;
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function isSoundEnabled(): boolean {
  return enabled;
}

export function setSoundEnabled(next: boolean): boolean {
  enabled = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, next ? '1' : '0');
  } catch {
    // Ignore storage errors in private browsing
  }
  if (next) {
    playSuccess(true);
  }
  return enabled;
}

/** Crisp 18ms mechanical micro-click for filter tabs and nav controls */
export function playClick(): void {
  if (!enabled) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1180, now);
  osc.frequency.exponentialRampToValueAtTime(340, now + 0.022);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.055, now + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.03);
}

/** Warm tactile thock for spring impulses, puck taps, and accordions */
export function playThock(): void {
  if (!enabled) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(240, now);
  osc.frequency.exponentialRampToValueAtTime(86, now + 0.055);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.08, now + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.062);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.068);
}

/** Soft studio swell for opening Case Study Drawer or Resume Sheet */
export function playDrawerOpen(): void {
  if (!enabled) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(260, now);
  osc.frequency.exponentialRampToValueAtTime(390, now + 0.09);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.045, now + 0.018);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.12);
}

/** Warm two-tone harmonic confirmation for copy email & form submission */
export function playSuccess(force = false): void {
  if (!enabled && !force) return;
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  [523.25, 783.99].forEach((freq, i) => {
    const start = now + i * 0.055;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(0.045, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.15);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(start);
    osc.stop(start + 0.16);
  });
}

/** Cinematic low-warm studio chord when clicking to enter from the intro reel */
export function playCinemaEnter(): void {
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  // Warm obsidian sub-bass + studio fifth swell (D2 + A2 + D3)
  [73.42, 110.0, 220.0, 329.63].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = i === 0 ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(i === 0 ? 220 : 900, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + 0.9);

    const peak = i === 0 ? 0.08 : 0.028;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.04 + i * 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 1.0);
  });
}
