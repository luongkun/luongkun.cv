/**
 * Zero-asset procedural WebAudio ambient music engine for luongkun.cv.
 * Synthesizes 3 original studio tracks (warm lo-fi pads, cyber-synth arps, deep space chords)
 * with real volume control, mute, track switching, live progress, and zero broken MP3 links.
 */

export interface StudioTrack {
  id: string;
  title: string;
  artist: string;
  bpm: number;
  durationSec: number;
  scale: number[];
  chords: number[][];
  bassPattern: number[];
  arpPattern: number[];
  wave: OscillatorType;
  filterHz: number;
}

export const STUDIO_TRACKS: StudioTrack[] = [
  {
    id: 'obsidian-drift',
    title: 'Obsidian Drift',
    artist: 'Luong Kun · Studio Tape 01',
    bpm: 84,
    durationSec: 156,
    // D minor 9 / dark lo-fi pentatonic
    scale: [146.83, 174.61, 220.0, 261.63, 293.66, 329.63, 349.23, 440.0],
    chords: [
      [146.83, 220.0, 261.63, 329.63], // Dm9
      [116.54, 174.61, 220.0, 293.66], // Bbmaj7
      [130.81, 196.0, 246.94, 293.66], // C6/9
      [110.0, 164.81, 220.0, 261.63],  // Am7
    ],
    bassPattern: [0, -1, 0, -1, 2, -1, 1, -1],
    arpPattern: [4, -1, 5, 3, -1, 6, 4, 2],
    wave: 'triangle',
    filterHz: 980,
  },
  {
    id: 'vermilion-pulse',
    title: 'Vermilion Pulse',
    artist: 'Luong Kun · Studio Tape 02',
    bpm: 106,
    durationSec: 142,
    // E minor / warm synthwave pulse
    scale: [164.81, 196.0, 246.94, 293.66, 329.63, 392.0, 493.88, 587.33],
    chords: [
      [164.81, 246.94, 293.66, 392.0], // Em7
      [130.81, 196.0, 246.94, 329.63], // Cmaj7
      [146.83, 220.0, 293.66, 369.99], // D6
      [123.47, 185.0, 246.94, 293.66], // Bm7
    ],
    bassPattern: [0, 0, -1, 0, 2, -1, 1, 0],
    arpPattern: [4, 5, 6, 4, 7, 6, 5, 3],
    wave: 'sawtooth',
    filterHz: 1280,
  },
  {
    id: 'midnight-monolith',
    title: 'Midnight Monolith',
    artist: 'Luong Kun · Studio Tape 03',
    bpm: 72,
    durationSec: 184,
    // C minor / deep ambient cinema
    scale: [130.81, 155.56, 196.0, 233.08, 261.63, 293.66, 311.13, 392.0],
    chords: [
      [130.81, 196.0, 233.08, 293.66], // Cm9
      [103.83, 155.56, 196.0, 261.63], // Abmaj7
      [116.54, 174.61, 233.08, 293.66], // Bb6
      [98.0, 146.83, 196.0, 233.08],   // Gm7
    ],
    bassPattern: [0, -1, -1, -1, 2, -1, -1, -1],
    arpPattern: [4, -1, 6, -1, 5, -1, 7, -1],
    wave: 'sine',
    filterHz: 760,
  },
];

export interface MusicSnapshot {
  playing: boolean;
  trackIndex: number;
  volume: number;
  muted: boolean;
  elapsedSec: number;
  durationSec: number;
}

type Listener = (snap: MusicSnapshot) => void;

class StudioMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqBins: Uint8Array<ArrayBuffer> | null = null;
  private delayNode: DelayNode | null = null;
  private stepTimer = 0;
  private clockTimer = 0;
  private stepCount = 0;

  private playing = false;
  private trackIndex = 0;
  private volume = 0.34;
  private muted = false;
  private elapsedSec = 0;
  private listeners = new Set<Listener>();

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    fn(this.getSnapshot());
    return () => {
      this.listeners.delete(fn);
    };
  }

  getSnapshot(): MusicSnapshot {
    return {
      playing: this.playing,
      trackIndex: this.trackIndex,
      volume: this.volume,
      muted: this.muted,
      elapsedSec: this.elapsedSec,
      durationSec: STUDIO_TRACKS[this.trackIndex].durationSec,
    };
  }

  private emit() {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;

      const ctx = new Ctor();
      const master = ctx.createGain();
      master.gain.value = this.muted ? 0 : this.volume;

      // Subtle atmospheric stereo ping-pong-style echo send
      const delay = ctx.createDelay(1.0);
      delay.delayTime.value = 0.34;
      const fb = ctx.createGain();
      fb.gain.value = 0.28;
      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1400;

      delay.connect(delayFilter);
      delayFilter.connect(fb);
      fb.connect(delay);
      delayFilter.connect(master);

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      analyser.smoothingTimeConstant = 0.82;

      master.connect(analyser);
      analyser.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = master;
      this.analyser = analyser;
      this.freqBins = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      this.delayNode = delay;
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  play(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (this.playing) return;
    this.playing = true;
    this.startScheduler();
    this.emit();
  }

  pause(): void {
    if (!this.playing) return;
    this.playing = false;
    this.stopScheduler();
    this.emit();
  }

  toggle(): void {
    if (this.playing) this.pause();
    else this.play();
  }

  selectTrack(index: number, autoPlay = true): void {
    this.trackIndex = (index + STUDIO_TRACKS.length) % STUDIO_TRACKS.length;
    this.elapsedSec = 0;
    this.stepCount = 0;
    if (autoPlay) {
      this.stopScheduler();
      this.playing = true;
      this.ensureContext();
      this.startScheduler();
    }
    this.emit();
  }

  next(): void {
    this.selectTrack(this.trackIndex + 1, true);
  }

  prev(): void {
    if (this.elapsedSec > 3) {
      this.elapsedSec = 0;
      this.stepCount = 0;
      this.emit();
      return;
    }
    this.selectTrack(this.trackIndex - 1, true);
  }

  seek(sec: number): void {
    const dur = STUDIO_TRACKS[this.trackIndex].durationSec;
    this.elapsedSec = Math.max(0, Math.min(dur, sec));
    this.emit();
  }

  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.volume > 0 && this.muted) this.muted = false;
    this.applyGain();
    this.emit();
  }

  toggleMute(): void {
    this.muted = !this.muted;
    this.applyGain();
    this.emit();
  }

  /**
   * Returns normalized 0..1 bass/low-mid audio energy from the live WebAudio AnalyserNode
   * for zero-allocation audio-reactive 3D visuals.
   */
  getAudioEnergy(): number {
    if (!this.playing || this.muted || !this.analyser || !this.freqBins) return 0;
    this.analyser.getByteFrequencyData(this.freqBins);
    // Average lower 10 bins (sub-bass, kick, warm chord fundamentals)
    const count = Math.min(10, this.freqBins.length);
    let sum = 0;
    for (let i = 0; i < count; i++) {
      sum += this.freqBins[i];
    }
    return Math.min(1, sum / (count * 255) * 1.45);
  }

  /** Synthesizes a subtle cinematic energy strike swell synced to intro lightning */
  playLightningStrike(big = false): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = big ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(big ? 115 : 190, now);
    osc.frequency.exponentialRampToValueAtTime(big ? 36 : 64, now + (big ? 0.65 : 0.25));

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(big ? 620 : 480, now);
    filter.frequency.exponentialRampToValueAtTime(90, now + (big ? 0.65 : 0.25));

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(big ? 0.34 : 0.14, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (big ? 0.72 : 0.28));

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    osc.stop(now + (big ? 0.76 : 0.32));
  }

  private applyGain() {
    if (!this.ctx || !this.masterGain) return;
    const target = this.muted ? 0 : this.volume;
    this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.04);
  }

  private startScheduler() {
    this.stopScheduler();
    const track = STUDIO_TRACKS[this.trackIndex];
    const eighthMs = (60 / track.bpm / 2) * 1000;

    // Fire initial beat right away so user hears immediate response on click
    this.playStep();

    this.stepTimer = window.setInterval(() => {
      if (!document.hidden && this.playing) {
        this.playStep();
      }
    }, eighthMs);

    this.clockTimer = window.setInterval(() => {
      if (!document.hidden && this.playing) {
        this.elapsedSec += 0.25;
        if (this.elapsedSec >= track.durationSec) {
          this.next();
          return;
        }
        this.emit();
      }
    }, 250);
  }

  private stopScheduler() {
    if (this.stepTimer) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = 0;
    }
    if (this.clockTimer) {
      window.clearInterval(this.clockTimer);
      this.clockTimer = 0;
    }
  }

  private playStep() {
    if (!this.ctx || !this.masterGain || !this.delayNode) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const track = STUDIO_TRACKS[this.trackIndex];
    const stepInBar = this.stepCount % 8;
    const barIndex = Math.floor(this.stepCount / 8) % track.chords.length;
    const eighthSec = 60 / track.bpm / 2;

    // 1. Warm sustained chord pad on beat 0 of every bar
    if (stepInBar === 0) {
      const chord = track.chords[barIndex];
      chord.forEach((freq) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(track.filterHz, now);

        const padDur = eighthSec * 8.2;
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.065, now + 0.35);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + padDur);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain!);
        gain.connect(this.delayNode!);

        osc.start(now);
        osc.stop(now + padDur + 0.05);
      });
    }

    // 2. Soft sub-kick pulse on beats 0 and 4
    if (stepInBar === 0 || stepInBar === 4) {
      const kick = ctx.createOscillator();
      const kGain = ctx.createGain();
      kick.type = 'sine';
      kick.frequency.setValueAtTime(102, now);
      kick.frequency.exponentialRampToValueAtTime(38, now + 0.14);

      kGain.gain.setValueAtTime(0.0001, now);
      kGain.gain.linearRampToValueAtTime(0.22, now + 0.006);
      kGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

      kick.connect(kGain);
      kGain.connect(this.masterGain);
      kick.start(now);
      kick.stop(now + 0.24);
    }

    // 3. Bass pulse
    const bassNoteIdx = track.bassPattern[stepInBar];
    if (bassNoteIdx >= 0) {
      const chordRoot = track.chords[barIndex][0];
      const freq = (bassNoteIdx === 0 ? chordRoot : track.scale[bassNoteIdx]) * 0.5;
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(360, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + eighthSec * 1.8);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + eighthSec * 1.9);
    }

    // 4. Delicate melodic arpeggio voice sent through stereo delay
    const arpIdx = track.arpPattern[stepInBar];
    if (arpIdx >= 0) {
      const freq = track.scale[arpIdx % track.scale.length];
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = track.wave;
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(track.filterHz * 1.15, now);
      filter.frequency.exponentialRampToValueAtTime(320, now + eighthSec * 1.5);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + eighthSec * 1.6);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      gain.connect(this.delayNode);

      osc.start(now);
      osc.stop(now + eighthSec * 1.7);
    }

    this.stepCount++;
  }
}

export const musicEngine = new StudioMusicEngine();
