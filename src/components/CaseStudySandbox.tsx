import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Radio, SlidersHorizontal, Sparkles, ZoomIn, ZoomOut } from 'lucide-react';
import { playClick, playThock } from '../utils/sound';

interface CaseStudySandboxProps {
  projectId: string;
}

/* -------------------------------------------------------------------------- */
/* 1. KINETIX STUDIO — Live Keyframe & Curve Scrubbing Micro-Compositor       */
/* -------------------------------------------------------------------------- */
type CurveMode = 'expoOut' | 'spring' | 'inOut';

function evalCurve(t: number, mode: CurveMode): number {
  const x = Math.max(0, Math.min(1, t));
  if (mode === 'expoOut') {
    return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
  }
  if (mode === 'spring') {
    return 1 - Math.exp(-6.2 * x) * Math.cos(14.5 * x);
  }
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function KinetixSandbox() {
  const [progress, setProgress] = useState(0.42);
  const [playing, setPlaying] = useState(true);
  const [curve, setCurve] = useState<CurveMode>('spring');

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      if (!document.hidden) {
        setProgress((prev) => (prev + dt * 0.42) % 1);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const eased = evalCurve(progress, curve);
  const frameNum = Math.round(progress * 120);

  return (
    <div className="space-y-4 rounded-xl border border-[rgba(244,241,234,0.14)] bg-[#0E0E0C] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs text-[#F4F1EA]">
          <Sparkles className="h-3.5 w-3.5 text-[#EB5E28]" aria-hidden="true" />
          <span className="font-medium">Timeline Compositor Sandbox</span>
        </div>
        <span className="font-mono-data text-xs text-[#A5A196]">
          Frame {String(frameNum).padStart(3, '0')}/120 · 120Hz
        </span>
      </div>

      {/* Live Composited Stage */}
      <div className="relative flex h-44 items-center justify-center overflow-hidden rounded-lg border border-[rgba(244,241,234,0.1)] bg-[#090908]">
        {/* Architectural guide crosshairs */}
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-[rgba(244,241,234,0.06)]" />
        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-[rgba(244,241,234,0.06)]" />

        {/* Outer Orbital Ring */}
        <div
          className="h-28 w-28 rounded-full border border-[rgba(244,241,234,0.22)]"
          style={{
            transform: `translate3d(${(eased - 0.5) * 140}px, 0, 0) rotate(${eased * 180}deg) scale(${0.86 + eased * 0.2})`,
          }}
        >
          <div className="h-2.5 w-2.5 -translate-x-1 -translate-y-1 rounded-full bg-[#EB5E28]" />
        </div>

        {/* Floating Obsidian Monolith */}
        <div
          className="absolute h-14 w-14 rounded-lg border border-[#EB5E28]/70 bg-[#171714]/90 shadow-[0_12px_32px_rgba(235,94,40,0.22)]"
          style={{
            transform: `translate3d(${(eased - 0.5) * 140}px, ${Math.sin(eased * Math.PI) * -18}px, 0) rotate(${-eased * 90}deg)`,
          }}
        />
      </div>

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => {
            playThock();
            setPlaying((p) => !p);
          }}
          className="pressable inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#EB5E28] px-4 text-xs font-semibold text-[#0B0B0A]"
        >
          {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
          <span>{playing ? 'Pause' : 'Play'}</span>
        </button>

        <input
          type="range"
          min={0}
          max={1}
          step={0.005}
          value={progress}
          aria-label="Scrub timeline progress"
          onChange={(e) => {
            setPlaying(false);
            setProgress(Number(e.target.value));
          }}
          className="h-1.5 min-w-[120px] flex-1 cursor-pointer appearance-none rounded-full bg-[#242420] accent-[#EB5E28]"
        />

        <div className="flex items-center gap-1.5">
          {(
            [
              ['spring', 'Spring'],
              ['expoOut', 'Expo Out'],
              ['inOut', 'Cubic'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                playClick();
                setCurve(id);
              }}
              className={`pressable h-8 cursor-pointer rounded-full border px-3 text-xs ${
                curve === id
                  ? 'border-[#EB5E28] bg-[#EB5E28]/15 text-[#F4F1EA]'
                  : 'border-[rgba(244,241,234,0.12)] bg-[#141411] text-[#A5A196]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. VANGUARD CLOUD — Interactive Zoomable Distributed Trace Flamegraph      */
/* -------------------------------------------------------------------------- */
interface TraceSpan {
  id: string;
  service: string;
  op: string;
  depth: number;
  startPct: number;
  widthPct: number;
  durationMs: number;
  region: string;
  hot?: boolean;
}

const TRACE_SPANS: TraceSpan[] = [
  { id: 's1', service: 'edge-router', op: 'HTTP GET /v2/traces', depth: 0, startPct: 0, widthPct: 100, durationMs: 148.2, region: 'SGN-edge' },
  { id: 's2', service: 'auth-jwt', op: 'verify_ed25519', depth: 1, startPct: 2, widthPct: 14, durationMs: 19.4, region: 'SGN-edge' },
  { id: 's3', service: 'query-planner', op: 'compile_ast_rollup', depth: 1, startPct: 17, widthPct: 78, durationMs: 115.6, region: 'SIN-core', hot: true },
  { id: 's4', service: 'clickhouse-01', op: 'scan_partition_2026', depth: 2, startPct: 21, widthPct: 48, durationMs: 71.2, region: 'SIN-db', hot: true },
  { id: 's5', service: 'clickhouse-02', op: 'merge_agg_buckets', depth: 2, startPct: 71, widthPct: 21, durationMs: 31.1, region: 'SIN-db' },
  { id: 's6', service: 'sse-encoder', op: 'stream_zstd_chunk', depth: 1, startPct: 95, widthPct: 5, durationMs: 7.4, region: 'SGN-edge' },
];

function VanguardSandbox() {
  const [selectedSpan, setSelectedSpan] = useState<TraceSpan>(TRACE_SPANS[3]);
  const [zoom, setZoom] = useState(1);
  const [hotOnly, setHotOnly] = useState(false);

  return (
    <div className="space-y-4 rounded-xl border border-[rgba(244,241,234,0.14)] bg-[#0E0E0C] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono-data text-xs text-[#F4F1EA]">
          Trace #9f4a · 148.2ms total
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              playClick();
              setHotOnly((h) => !h);
            }}
            className={`pressable h-8 cursor-pointer rounded-full border px-3 text-xs ${
              hotOnly
                ? 'border-[#EB5E28] bg-[#EB5E28]/15 text-[#F4F1EA]'
                : 'border-[rgba(244,241,234,0.14)] bg-[#141411] text-[#A5A196]'
            }`}
          >
            Hot Path Only
          </button>
          <button
            type="button"
            onClick={() => {
              playClick();
              setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))));
            }}
            className="pressable inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[rgba(244,241,234,0.14)] bg-[#141411] text-[#F4F1EA]"
            aria-label="Zoom out flamegraph"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              playClick();
              setZoom((z) => Math.min(2.5, Number((z + 0.5).toFixed(1))));
            }}
            className="pressable inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[rgba(244,241,234,0.14)] bg-[#141411] text-[#F4F1EA]"
            aria-label="Zoom in flamegraph"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Zoomable Flamegraph Viewport */}
      <div className="overflow-x-auto rounded-lg border border-[rgba(244,241,234,0.1)] bg-[#090908] p-3">
        <div
          className="relative space-y-2 transition-[width] duration-200"
          style={{ width: `${zoom * 100}%`, minWidth: '100%' }}
        >
          {[0, 1, 2].map((depth) => (
            <div key={depth} className="relative h-8 w-full">
              {TRACE_SPANS.filter((s) => s.depth === depth).map((span) => {
                const dimmed = hotOnly && !span.hot;
                const active = selectedSpan.id === span.id;
                return (
                  <button
                    key={span.id}
                    type="button"
                    onClick={() => {
                      playClick();
                      setSelectedSpan(span);
                    }}
                    style={{ left: `${span.startPct}%`, width: `${span.widthPct}%` }}
                    className={`absolute top-0 bottom-0 flex cursor-pointer items-center justify-between overflow-hidden rounded px-2 text-left text-[11px] transition-opacity duration-150 ${
                      span.hot
                        ? 'bg-[#EB5E28] text-[#0B0B0A] font-semibold'
                        : 'bg-[#1F1F1B] text-[#F4F1EA] border border-[rgba(244,241,234,0.14)]'
                    } ${active ? 'ring-2 ring-[#F4F1EA]' : ''} ${dimmed ? 'opacity-25' : 'opacity-100'}`}
                  >
                    <span className="truncate">{span.service}</span>
                    <span className="font-mono-data ml-1 hidden shrink-0 sm:inline">
                      {span.durationMs}ms
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Selected Span Telemetry Inspector */}
      <div className="grid grid-cols-2 gap-3 rounded-lg border border-[rgba(244,241,234,0.1)] bg-[#141411] p-3.5 text-xs sm:grid-cols-4">
        <div>
          <span className="block text-[#A5A196]">Service</span>
          <span className="font-mono-data mt-0.5 block text-[#F4F1EA]">{selectedSpan.service}</span>
        </div>
        <div>
          <span className="block text-[#A5A196]">Operation</span>
          <span className="font-mono-data mt-0.5 block truncate text-[#F4F1EA]">{selectedSpan.op}</span>
        </div>
        <div>
          <span className="block text-[#A5A196]">Duration</span>
          <span className="font-mono-data mt-0.5 block text-[#EB5E28]">{selectedSpan.durationMs}ms</span>
        </div>
        <div>
          <span className="block text-[#A5A196]">Edge Region</span>
          <span className="font-mono-data mt-0.5 block text-[#F4F1EA]">{selectedSpan.region}</span>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. MONOLITH COMMERCE — Zero-CLS Material & Token Switcher                  */
/* -------------------------------------------------------------------------- */
const SWATCHES = [
  { id: 'obsidian', name: 'Obsidian Slate', bg: '#10100E', accent: '#EB5E28', contrast: '17.4:1 AAA', finish: 'Matte Anodized · 0.00 CLS' },
  { id: 'basalt', name: 'Warm Basalt', bg: '#1B1815', accent: '#E69F45', contrast: '14.8:1 AAA', finish: 'Raw Stoneware · 0.00 CLS' },
  { id: 'titanium', name: 'Brushed Titanium', bg: '#16181A', accent: '#D9E2EC', contrast: '15.2:1 AAA', finish: 'Bead-Blasted Alloy · 0.00 CLS' },
  { id: 'moss', name: 'Mineral Moss', bg: '#121714', accent: '#86C995', contrast: '15.9:1 AAA', finish: 'Patina Glaze · 0.00 CLS' },
];

function MonolithSandbox() {
  const [active, setActive] = useState(SWATCHES[0]);

  return (
    <div className="space-y-4 rounded-xl border border-[rgba(244,241,234,0.14)] bg-[#0E0E0C] p-5">
      <div className="flex items-center justify-between text-xs">
        <span className="flex items-center gap-2 font-medium text-[#F4F1EA]">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#EB5E28]" aria-hidden="true" />
          Multi-Brand DTCG Token Switcher
        </span>
        <span className="font-mono-data text-[#A5A196]">{active.contrast}</span>
      </div>

      {/* Live Token Preview Surface */}
      <div
        className="flex flex-col justify-between gap-5 rounded-xl border border-[rgba(244,241,234,0.14)] p-5 transition-colors duration-250 sm:flex-row sm:items-center"
        style={{ backgroundColor: active.bg }}
      >
        <div className="space-y-1.5">
          <span className="font-mono-data block text-[11px]" style={{ color: active.accent }}>
            {active.finish}
          </span>
          <h4 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#F4F1EA]">
            Vessel No. 04 — {active.name}
          </h4>
          <p className="text-xs text-[#A5A196]">
            Instant token swap verified with zero layout shift and guaranteed contrast floor.
          </p>
        </div>

        <span
          className="font-mono-data inline-flex shrink-0 items-center rounded-full px-4 py-2 text-xs font-semibold text-[#0B0B0A] transition-colors duration-200"
          style={{ backgroundColor: active.accent }}
        >
          $320 · In Stock
        </span>
      </div>

      {/* Swatch Selector */}
      <div className="flex flex-wrap gap-2">
        {SWATCHES.map((swatch) => (
          <button
            key={swatch.id}
            type="button"
            onClick={() => {
              playClick();
              setActive(swatch);
            }}
            className={`pressable inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-xs ${
              active.id === swatch.id
                ? 'border-[#F4F1EA] bg-[#1D1D19] text-[#F4F1EA]'
                : 'border-[rgba(244,241,234,0.12)] bg-[#131311] text-[#A5A196]'
            }`}
          >
            <span
              className="h-3 w-3 rounded-full border border-white/25"
              style={{ backgroundColor: swatch.accent }}
              aria-hidden="true"
            />
            <span>{swatch.name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. AETHER AUDIO — Real Playable WebAudio Synth + Live Oscilloscope         */
/* -------------------------------------------------------------------------- */
const NOTES = [
  { label: 'C4', freq: 261.63 },
  { label: 'D4', freq: 293.66 },
  { label: 'E4', freq: 329.63 },
  { label: 'G4', freq: 392.0 },
  { label: 'A4', freq: 440.0 },
  { label: 'C5', freq: 523.25 },
];

function AetherSandbox() {
  const [cutoff, setCutoff] = useState(1450);
  const [wave, setWave] = useState<OscillatorType>('triangle');
  const [activeNote, setActiveNote] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx2d = canvas.getContext('2d');
    if (!ctx2d) return;

    let raf = 0;
    const data = new Uint8Array(128);

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx2d.fillStyle = '#090908';
      ctx2d.fillRect(0, 0, w, h);

      // Center guide
      ctx2d.strokeStyle = 'rgba(244,241,234,0.08)';
      ctx2d.beginPath();
      ctx2d.moveTo(0, h / 2);
      ctx2d.lineTo(w, h / 2);
      ctx2d.stroke();

      const analyser = analyserRef.current;
      ctx2d.strokeStyle = '#EB5E28';
      ctx2d.lineWidth = 2;
      ctx2d.beginPath();

      if (analyser) {
        analyser.getByteTimeDomainData(data);
        for (let i = 0; i < data.length; i++) {
          const x = (i / (data.length - 1)) * w;
          const v = (data[i] - 128) / 128;
          const y = h / 2 + v * (h * 0.42);
          if (i === 0) ctx2d.moveTo(x, y);
          else ctx2d.lineTo(x, y);
        }
      } else {
        ctx2d.moveTo(0, h / 2);
        ctx2d.lineTo(w, h / 2);
      }
      ctx2d.stroke();

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  const triggerNote = (note: { label: string; freq: number }) => {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;

    if (!ctxRef.current) {
      const ac = new AudioCtor();
      const analyser = ac.createAnalyser();
      analyser.fftSize = 256;
      analyser.connect(ac.destination);
      ctxRef.current = ac;
      analyserRef.current = analyser;
    }

    const ac = ctxRef.current;
    const analyser = analyserRef.current!;
    if (ac.state === 'suspended') {
      ac.resume().catch(() => {});
    }

    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const filter = ac.createBiquadFilter();
    const gain = ac.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(note.freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, now);
    filter.Q.setValueAtTime(4.2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(analyser);

    osc.start(now);
    osc.stop(now + 0.6);

    setActiveNote(note.label);
    window.setTimeout(() => setActiveNote((cur) => (cur === note.label ? null : cur)), 240);
  };

  return (
    <div className="space-y-4 rounded-xl border border-[rgba(244,241,234,0.14)] bg-[#0E0E0C] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-2 font-medium text-[#F4F1EA]">
          <Radio className="h-3.5 w-3.5 text-[#EB5E28]" aria-hidden="true" />
          Live WebAudio Synth &amp; Oscilloscope
        </span>
        <span className="font-mono-data text-[#A5A196]">LPF {cutoff} Hz · {wave}</span>
      </div>

      {/* Live Canvas Oscilloscope */}
      <canvas
        ref={canvasRef}
        width={480}
        height={88}
        className="h-[88px] w-full rounded-lg border border-[rgba(244,241,234,0.1)]"
        aria-label="Live synthesizer waveform oscilloscope"
      />

      {/* Playable Pentatonic Pads */}
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
        {NOTES.map((note) => (
          <button
            key={note.label}
            type="button"
            onClick={() => triggerNote(note)}
            className={`pressable h-12 cursor-pointer rounded-lg border font-mono-data text-xs font-semibold ${
              activeNote === note.label
                ? 'border-[#F47442] bg-[#EB5E28] text-[#0B0B0A]'
                : 'border-[rgba(244,241,234,0.14)] bg-[#141411] text-[#F4F1EA] hover:border-[#EB5E28]'
            }`}
          >
            {note.label}
          </button>
        ))}
      </div>

      {/* Filter Cutoff + Waveform */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <label className="flex flex-1 items-center gap-3 text-xs text-[#A5A196]">
          <span className="shrink-0">Cutoff</span>
          <input
            type="range"
            min={260}
            max={4400}
            step={40}
            value={cutoff}
            onChange={(e) => setCutoff(Number(e.target.value))}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#242420] accent-[#EB5E28]"
          />
        </label>

        <div className="flex items-center gap-1.5">
          {(['triangle', 'sawtooth', 'sine'] as const).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setWave(w)}
              className={`pressable h-8 cursor-pointer rounded-full border px-3 text-xs capitalize ${
                wave === w
                  ? 'border-[#EB5E28] bg-[#EB5E28]/15 text-[#F4F1EA]'
                  : 'border-[rgba(244,241,234,0.12)] bg-[#141411] text-[#A5A196]'
              }`}
            >
              {w}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CaseStudySandbox({ projectId }: CaseStudySandboxProps) {
  switch (projectId) {
    case 'kinetix-studio':
      return <KinetixSandbox />;
    case 'vanguard-cloud':
      return <VanguardSandbox />;
    case 'monolith-commerce':
      return <MonolithSandbox />;
    case 'aether-audio':
      return <AetherSandbox />;
    default:
      return <KinetixSandbox />;
  }
}
