import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  Cpu,
  Pause,
  Play,
  RefreshCw,
  Server,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  getStudioShaderMood,
  setStudioShaderMood,
  type StudioShaderMood,
} from './SpatialDepthBackground';
import { musicEngine } from '../utils/musicEngine';
import { playClick, playThock } from '../utils/sound';

type WorkbenchTab = 'edge' | 'spring' | 'shader';

interface EdgeRegion {
  code: string;
  city: string;
  baseMs: number;
  hitRate: string;
}

const EDGE_REGIONS: EdgeRegion[] = [
  { code: 'SGN', city: 'Ho Chi Minh', baseMs: 11, hitRate: '99.6%' },
  { code: 'SIN', city: 'Singapore', baseMs: 19, hitRate: '99.4%' },
  { code: 'NRT', city: 'Tokyo', baseMs: 46, hitRate: '99.1%' },
  { code: 'FRA', city: 'Frankfurt', baseMs: 132, hitRate: '98.8%' },
];

interface SpringConfig {
  id: string;
  label: string;
  stiffness: number;
  damping: number;
  mass: number;
}

const SPRING_CONFIGS: SpringConfig[] = [
  { id: 'snappy', label: 'Snappy', stiffness: 420, damping: 30, mass: 0.8 },
  { id: 'studio', label: 'Studio', stiffness: 250, damping: 22, mass: 1.0 },
  { id: 'elastic', label: 'Elastic', stiffness: 320, damping: 13, mass: 0.9 },
];

const SHADER_MOODS: Array<{
  id: StudioShaderMood;
  label: string;
  chromeMix: string;
  emberBoost: string;
  swatch: string;
}> = [
  { id: 'molten', label: 'Molten Obsidian', chromeMix: '0.00', emberBoost: '0.00', swatch: '#EB5E28' },
  { id: 'alabaster', label: 'Alabaster Chrome', chromeMix: '1.00', emberBoost: '0.00', swatch: '#F4F1EA' },
  { id: 'ember', label: 'Ember Forge', chromeMix: '0.00', emberBoost: '1.00', swatch: '#FF8547' },
];

interface TraceEntry {
  id: number;
  region: string;
  status: string;
  cache: string;
  ms: string;
}

function buildMiniSpringPath(stiffness: number, damping: number, mass: number): string {
  const w = 220;
  const base = 52;
  const target = 16;
  const steps = 64;
  const dt = 1.0 / steps;
  let x = 0;
  let v = 0;
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const px = (i / steps) * w;
    const py = Math.max(4, Math.min(60, base - x * (base - target)));
    pts.push(`${i === 0 ? 'M' : 'L'}${px.toFixed(1)},${py.toFixed(1)}`);
    for (let s = 0; s < 4; s++) {
      const a = (-stiffness * (x - 1) - damping * v) / mass;
      v += a * (dt / 4);
      x += v * (dt / 4);
    }
  }
  return pts.join(' ');
}

/**
 * Interactive Hero Studio Workbench:
 * Left: Clean syntax-highlighted code editor whose live values mutate in real time.
 * Right: Live runnable preview (Cloudflare Edge latency monitor, Framer Motion spring sandbox,
 *        and a real-time WebGL 3D shader lighting + WebAudio spectrum console synced to the background).
 */
export function HeroStudioWorkbench() {
  const reduced = useReducedMotion();
  const [tab, setTab] = useState<WorkbenchTab>('edge');

  // --- Tab 1: Edge Worker state ---
  const [regionIdx, setRegionIdx] = useState(0);
  const [pingCount, setPingCount] = useState(0);
  const [latencySeries, setLatencySeries] = useState<number[]>([12, 11, 13, 10, 11, 12, 11, 10, 12, 11]);
  const [traces, setTraces] = useState<TraceEntry[]>([
    { id: 1, region: 'SGN', status: '200 OK', cache: 'HIT', ms: '11.2ms' },
    { id: 2, region: 'SGN', status: '200 OK', cache: 'HIT', ms: '10.8ms' },
    { id: 3, region: 'SGN', status: '200 OK', cache: 'REVALIDATED', ms: '12.4ms' },
  ]);

  // --- Tab 2: Spring Physics state ---
  const [springIdx, setSpringIdx] = useState(0);
  const [springOn, setSpringOn] = useState(false);

  // --- Tab 3: Live 3D Shader & Audio state ---
  const [mood, setMood] = useState<StudioShaderMood>(() => getStudioShaderMood());
  const [musicPlaying, setMusicPlaying] = useState(() => musicEngine.getSnapshot().playing);
  const [audioEnergy, setAudioEnergy] = useState(0);
  const [bars, setBars] = useState<number[]>(() => Array.from({ length: 20 }, (_, i) => 0.18 + Math.sin(i * 0.5) * 0.1));

  const activeRegion = EDGE_REGIONS[regionIdx];
  const activeSpring = SPRING_CONFIGS[springIdx];
  const activeMoodObj = SHADER_MOODS.find((m) => m.id === mood) || SHADER_MOODS[0];

  const springPath = useMemo(
    () => buildMiniSpringPath(activeSpring.stiffness, activeSpring.damping, activeSpring.mass),
    [activeSpring]
  );

  // Sync music playing status from the shared WebAudio engine
  useEffect(() => {
    return musicEngine.subscribe((snap) => {
      setMusicPlaying(snap.playing);
    });
  }, []);

  // Gentle live edge telemetry tick only while Tab 1 is visible
  useEffect(() => {
    if (tab !== 'edge' || reduced) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      const base = EDGE_REGIONS[regionIdx].baseMs;
      const jitter = Math.round((Math.random() - 0.5) * Math.max(2, base * 0.16));
      setLatencySeries((prev) => [...prev.slice(1), Math.max(4, base + jitter)]);
    }, 1400);
    return () => window.clearInterval(timer);
  }, [tab, regionIdx, reduced]);

  // Lightweight live spectrum loop only while Tab 3 is active (zero idle overhead)
  useEffect(() => {
    if (tab !== 'shader') return;
    let raf = 0;
    let lastTick = 0;
    const tick = (now: number) => {
      if (!document.hidden && now - lastTick > 42) {
        lastTick = now;
        const live = musicEngine.getAudioEnergy();
        setAudioEnergy(live);
        const phase = now * 0.0032;
        setBars(
          Array.from({ length: 20 }, (_, i) => {
            const bell = Math.sin(((i + 0.5) / 20) * Math.PI);
            const harmonic =
              0.5 +
              0.35 * Math.sin(phase * 1.4 + i * 0.52) +
              0.15 * Math.cos(phase * 2.3 - i * 0.85);
            const amp = live > 0.01 ? 0.16 + live * 0.84 * harmonic : 0.14 + 0.28 * harmonic;
            return Math.max(0.1, Math.min(1, amp * (0.45 + 0.55 * bell)));
          })
        );
      }
      raf = window.requestAnimationFrame(tick);
    };
    if (!reduced) {
      raf = window.requestAnimationFrame(tick);
    }
    return () => window.cancelAnimationFrame(raf);
  }, [tab, reduced]);

  const handleSelectRegion = (idx: number) => {
    playClick();
    setRegionIdx(idx);
    const r = EDGE_REGIONS[idx];
    setLatencySeries(
      Array.from({ length: 10 }, (_, i) => Math.max(5, Math.round(r.baseMs + Math.sin(i * 1.3) * Math.max(1, r.baseMs * 0.08))))
    );
    setTraces((prev) => [
      {
        id: Date.now(),
        region: r.code,
        status: '200 OK',
        cache: 'EDGE-POP',
        ms: `${(r.baseMs + Math.random() * 1.4).toFixed(1)}ms`,
      },
      ...prev.slice(0, 2),
    ]);
  };

  const handlePingEdge = () => {
    playThock();
    setPingCount((c) => c + 1);
    const msVal = Math.max(4.2, activeRegion.baseMs + (Math.random() - 0.5) * 2.4);
    setLatencySeries((prev) => [...prev.slice(1), Math.round(msVal)]);
    setTraces((prev) => [
      {
        id: Date.now(),
        region: activeRegion.code,
        status: '200 OK',
        cache: pingCount % 3 === 2 ? 'STALE-REVAL' : 'HIT',
        ms: `${msVal.toFixed(1)}ms`,
      },
      ...prev.slice(0, 2),
    ]);
  };

  const handleSelectSpring = (idx: number) => {
    playClick();
    setSpringIdx(idx);
    setSpringOn((prev) => !prev);
  };

  const handleSelectMood = (nextMood: StudioShaderMood) => {
    playThock();
    setMood(nextMood);
    setStudioShaderMood(nextMood);
  };

  // Compute SVG polyline for edge latency sparkline
  const sparklinePoints = useMemo(() => {
    const maxV = Math.max(...latencySeries, 20) * 1.18;
    const minV = Math.max(0, Math.min(...latencySeries) * 0.72);
    const range = Math.max(1, maxV - minV);
    return latencySeries
      .map((val, i) => {
        const x = (i / (latencySeries.length - 1)) * 220;
        const y = 46 - ((val - minV) / range) * 36;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [latencySeries]);

  const tabs: Array<{ id: WorkbenchTab; file: string; icon: typeof Server }> = [
    { id: 'edge', file: 'edge-worker.ts', icon: Server },
    { id: 'spring', file: 'spring-physics.tsx', icon: Sparkles },
    { id: 'shader', file: 'obsidian-knot.glsl', icon: Cpu },
  ];

  const statusPill =
    tab === 'edge'
      ? `EDGE · ${activeRegion.code} ${latencySeries[latencySeries.length - 1]}ms`
      : tab === 'spring'
        ? `SPRING · ${activeSpring.stiffness}/${activeSpring.damping}`
        : `WEBGL · 1:1 MSAA`;

  return (
    <div className="hero-decoration-fade" style={{ '--delay': '120ms' } as React.CSSProperties}>
      {/* Studio IDE Chrome Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[rgba(244,241,234,0.11)] bg-[#0E0E0C]/92 px-3.5 py-2.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {/* Minimalist monochrome window dots */}
          <div className="hidden items-center gap-1.5 sm:flex" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full border border-[rgba(244,241,234,0.18)] bg-[#1B1B18]" />
            <span className="h-2.5 w-2.5 rounded-full border border-[rgba(244,241,234,0.18)] bg-[#1B1B18]" />
            <span className="h-2.5 w-2.5 rounded-full border border-[rgba(244,241,234,0.18)] bg-[#1B1B18]" />
          </div>

          <div
            role="tablist"
            aria-label="Interactive code and live preview modules"
            className="flex items-center gap-1"
          >
            {tabs.map((item) => {
              const Icon = item.icon;
              const isActive = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    playClick();
                    setTab(item.id);
                  }}
                  className={`pressable relative inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 font-mono-data text-[11px] transition-colors sm:gap-2 sm:px-3 sm:text-xs ${
                    isActive
                      ? 'border border-[rgba(235,94,40,0.42)] bg-[#191815] text-[#F4F1EA]'
                      : 'border border-transparent text-[#A5A196] hover:bg-[#151512] hover:text-[#F4F1EA]'
                  }`}
                >
                  <Icon
                    className={`h-3.5 w-3.5 ${isActive ? 'text-[#EB5E28]' : 'text-[#7C786E]'}`}
                    aria-hidden="true"
                  />
                  <span>{item.file}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="hidden items-center gap-2 font-mono-data text-[11px] text-[#A5A196] md:flex">
          <span className="h-1.5 w-1.5 rounded-full bg-[#4ADE80]" aria-hidden="true" />
          <span className="text-[#F4F1EA]">{statusPill}</span>
        </div>
      </div>

      {/* Main Split Body: Left Code Editor | Right Interactive Live Output */}
      <div className="grid grid-cols-1 divide-y divide-[rgba(244,241,234,0.1)] lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* LEFT 7 COLS: Live Syntax-Highlighted Studio Code */}
        <div className="flex flex-col justify-between bg-[#0B0B0A]/86 lg:col-span-7">
          <div className="overflow-x-auto px-4 py-5 font-mono-data text-[12px] leading-[1.72] sm:px-6 sm:text-[12.5px]">
            {tab === 'edge' && (
              <div className="min-w-[420px] space-y-0.5">
                <CodeLine n={1}>
                  <span className="text-[#6D6A62]">// Cloudflare Workers edge telemetry router</span>
                </CodeLine>
                <CodeLine n={2}>
                  <span className="text-[#F47442]">export default</span>{' '}
                  <span className="text-[#F4F1EA]">{'{'}</span>
                </CodeLine>
                <CodeLine n={3}>
                  {'  '}
                  <span className="text-[#F47442]">async</span>{' '}
                  <span className="text-[#E5C07B]">fetch</span>
                  <span className="text-[#A5A196]">(req: Request, env: Env) {'{'}</span>
                </CodeLine>
                <CodeLine n={4} active>
                  {'    '}
                  <span className="text-[#F47442]">const</span>{' '}
                  <span className="text-[#F4F1EA]">colo</span>{' '}
                  <span className="text-[#A5A196]">= req.cf?.colo ?? </span>
                  <span className="text-[#98C379]">&apos;{activeRegion.code}&apos;</span>
                  <span className="text-[#A5A196]">;</span>
                  <span className="text-[#6D6A62]"> // {activeRegion.city}</span>
                </CodeLine>
                <CodeLine n={5}>
                  {'    '}
                  <span className="text-[#F47442]">const</span>{' '}
                  <span className="text-[#F4F1EA]">cached</span>{' '}
                  <span className="text-[#A5A196]">= </span>
                  <span className="text-[#F47442]">await</span>{' '}
                  <span className="text-[#F4F1EA]">caches.default.</span>
                  <span className="text-[#E5C07B]">match</span>
                  <span className="text-[#A5A196]">(req);</span>
                </CodeLine>
                <CodeLine n={6}>
                  {'    '}
                  <span className="text-[#F47442]">if</span>{' '}
                  <span className="text-[#A5A196]">(cached) </span>
                  <span className="text-[#F47442]">return</span>{' '}
                  <span className="text-[#F4F1EA]">cached;</span>
                </CodeLine>
                <CodeLine n={7}>{' '}</CodeLine>
                <CodeLine n={8} active>
                  {'    '}
                  <span className="text-[#F47442]">const</span>{' '}
                  <span className="text-[#F4F1EA]">latencyMs</span>{' '}
                  <span className="text-[#A5A196]">= </span>
                  <span className="text-[#EB5E28]">{latencySeries[latencySeries.length - 1]}</span>
                  <span className="text-[#A5A196]">;</span>
                  <span className="text-[#6D6A62]"> // hit ratio {activeRegion.hitRate}</span>
                </CodeLine>
                <CodeLine n={9}>
                  {'    '}
                  <span className="text-[#F47442]">return</span>{' '}
                  <span className="text-[#F4F1EA]">Response.</span>
                  <span className="text-[#E5C07B]">json</span>
                  <span className="text-[#A5A196]">({'{'}</span>{' '}
                  <span className="text-[#F4F1EA]">colo, latencyMs, cls: </span>
                  <span className="text-[#EB5E28]">0.00</span>{' '}
                  <span className="text-[#A5A196]">{'}'}, {'{'}</span>
                </CodeLine>
                <CodeLine n={10}>
                  {'      '}
                  <span className="text-[#F4F1EA]">headers: {'{'} </span>
                  <span className="text-[#98C379]">&apos;Cache-Control&apos;</span>
                  <span className="text-[#A5A196]">: </span>
                  <span className="text-[#98C379]">&apos;public, s-maxage=300&apos;</span>
                  <span className="text-[#F4F1EA]"> {'}'}</span>
                </CodeLine>
                <CodeLine n={11}>
                  {'    '}
                  <span className="text-[#A5A196]">{'}'});</span>
                </CodeLine>
                <CodeLine n={12}>
                  {'  '}
                  <span className="text-[#A5A196]">{'}'}</span>
                </CodeLine>
                <CodeLine n={13}>
                  <span className="text-[#F4F1EA]">{'}'}</span>
                  <span className="text-[#A5A196]">;</span>
                </CodeLine>
              </div>
            )}

            {tab === 'spring' && (
              <div className="min-w-[420px] space-y-0.5">
                <CodeLine n={1}>
                  <span className="text-[#6D6A62]">// GPU-composited interruptible spring control</span>
                </CodeLine>
                <CodeLine n={2}>
                  <span className="text-[#F47442]">export function</span>{' '}
                  <span className="text-[#E5C07B]">TactileOrb</span>
                  <span className="text-[#A5A196]">({'{'} active {'}'}: Props) {'{'}</span>
                </CodeLine>
                <CodeLine n={3}>
                  {'  '}
                  <span className="text-[#F47442]">return</span>{' '}
                  <span className="text-[#A5A196]">(</span>
                </CodeLine>
                <CodeLine n={4}>
                  {'    '}
                  <span className="text-[#A5A196]">&lt;</span>
                  <span className="text-[#E5C07B]">motion.div</span>
                </CodeLine>
                <CodeLine n={5}>
                  {'      '}
                  <span className="text-[#F4F1EA]">animate</span>
                  <span className="text-[#A5A196]">={'{{'} x: active ? </span>
                  <span className="text-[#EB5E28]">116</span>
                  <span className="text-[#A5A196]"> : </span>
                  <span className="text-[#EB5E28]">0</span>
                  <span className="text-[#A5A196]">, scale: active ? </span>
                  <span className="text-[#EB5E28]">1.08</span>
                  <span className="text-[#A5A196]"> : </span>
                  <span className="text-[#EB5E28]">1</span>
                  <span className="text-[#A5A196]"> {'}}'}</span>
                </CodeLine>
                <CodeLine n={6} active>
                  {'      '}
                  <span className="text-[#F4F1EA]">transition</span>
                  <span className="text-[#A5A196]">={'{{'} type: </span>
                  <span className="text-[#98C379]">&apos;spring&apos;</span>
                  <span className="text-[#A5A196]">,</span>
                </CodeLine>
                <CodeLine n={7} active>
                  {'        '}
                  <span className="text-[#F4F1EA]">stiffness: </span>
                  <span className="text-[#EB5E28]">{activeSpring.stiffness}</span>
                  <span className="text-[#A5A196]">,</span>
                  <span className="text-[#6D6A62]"> // preset: {activeSpring.label}</span>
                </CodeLine>
                <CodeLine n={8} active>
                  {'        '}
                  <span className="text-[#F4F1EA]">damping: </span>
                  <span className="text-[#EB5E28]">{activeSpring.damping}</span>
                  <span className="text-[#A5A196]">, mass: </span>
                  <span className="text-[#EB5E28]">{activeSpring.mass.toFixed(1)}</span>
                </CodeLine>
                <CodeLine n={9}>
                  {'      '}
                  <span className="text-[#A5A196]">{'}}'}</span>
                </CodeLine>
                <CodeLine n={10}>
                  {'      '}
                  <span className="text-[#F4F1EA]">whileTap</span>
                  <span className="text-[#A5A196]">={'{{'} scale: </span>
                  <span className="text-[#EB5E28]">0.95</span>
                  <span className="text-[#A5A196]"> {'}}'}</span>
                </CodeLine>
                <CodeLine n={11}>
                  {'    '}
                  <span className="text-[#A5A196]">/&gt;</span>
                </CodeLine>
                <CodeLine n={12}>
                  {'  '}
                  <span className="text-[#A5A196]">);</span>
                </CodeLine>
                <CodeLine n={13}>
                  <span className="text-[#A5A196]">{'}'}</span>
                </CodeLine>
              </div>
            )}

            {tab === 'shader' && (
              <div className="min-w-[420px] space-y-0.5">
                <CodeLine n={1}>
                  <span className="text-[#6D6A62]">// Live native-res MSAA Torus Knot (p=2, q=3) shader</span>
                </CodeLine>
                <CodeLine n={2}>
                  <span className="text-[#F47442]">uniform float</span>{' '}
                  <span className="text-[#F4F1EA]">uTime, uAudio;</span>
                  <span className="text-[#6D6A62]"> // live bass: {audioEnergy.toFixed(2)}</span>
                </CodeLine>
                <CodeLine n={3} active>
                  <span className="text-[#F47442]">const float</span>{' '}
                  <span className="text-[#F4F1EA]">uChromeMix</span>{' '}
                  <span className="text-[#A5A196]">= </span>
                  <span className="text-[#EB5E28]">{activeMoodObj.chromeMix}</span>
                  <span className="text-[#A5A196]">;</span>
                  <span className="text-[#6D6A62]"> // {activeMoodObj.label}</span>
                </CodeLine>
                <CodeLine n={4} active>
                  <span className="text-[#F47442]">const float</span>{' '}
                  <span className="text-[#F4F1EA]">uEmberBoost</span>{' '}
                  <span className="text-[#A5A196]">= </span>
                  <span className="text-[#EB5E28]">{activeMoodObj.emberBoost}</span>
                  <span className="text-[#A5A196]">;</span>
                </CodeLine>
                <CodeLine n={5}>{' '}</CodeLine>
                <CodeLine n={6}>
                  <span className="text-[#F47442]">vec3</span>{' '}
                  <span className="text-[#E5C07B]">shadeObsidian</span>
                  <span className="text-[#A5A196]">(vec3 N, vec3 V, vec3 R) {'{'}</span>
                </CodeLine>
                <CodeLine n={7}>
                  {'  '}
                  <span className="text-[#F47442]">float</span>{' '}
                  <span className="text-[#F4F1EA]">fresnel</span>{' '}
                  <span className="text-[#A5A196]">= pow(</span>
                  <span className="text-[#EB5E28]">1.0</span>
                  <span className="text-[#A5A196]"> - dot(N, V), </span>
                  <span className="text-[#EB5E28]">3.4</span>
                  <span className="text-[#A5A196]">);</span>
                </CodeLine>
                <CodeLine n={8}>
                  {'  '}
                  <span className="text-[#F47442]">vec3</span>{' '}
                  <span className="text-[#F4F1EA]">rim</span>{' '}
                  <span className="text-[#A5A196]">= mix(VERMILION, ALABASTER, uChromeMix);</span>
                </CodeLine>
                <CodeLine n={9}>
                  {'  '}
                  <span className="text-[#F47442]">vec3</span>{' '}
                  <span className="text-[#F4F1EA]">env</span>{' '}
                  <span className="text-[#A5A196]">= </span>
                  <span className="text-[#E5C07B]">studioEnv</span>
                  <span className="text-[#A5A196]">(R) * (</span>
                  <span className="text-[#EB5E28]">0.26</span>
                  <span className="text-[#A5A196]"> + </span>
                  <span className="text-[#EB5E28]">0.74</span>
                  <span className="text-[#A5A196]"> * fresnel);</span>
                </CodeLine>
                <CodeLine n={10}>
                  {'  '}
                  <span className="text-[#F47442]">return</span>{' '}
                  <span className="text-[#E5C07B]">acesToneMap</span>
                  <span className="text-[#A5A196]">(env + rim * (</span>
                  <span className="text-[#EB5E28]">0.58</span>
                  <span className="text-[#A5A196]"> + uAudio + uEmberBoost));</span>
                </CodeLine>
                <CodeLine n={11}>
                  <span className="text-[#A5A196]">{'}'}</span>
                </CodeLine>
              </div>
            )}
          </div>

          {/* Code Pane Footer Status Bar */}
          <div className="flex items-center justify-between border-t border-[rgba(244,241,234,0.08)] px-4 py-2 font-mono-data text-[10.5px] text-[#7C786E] sm:px-6">
            <span>UTF-8 · {tab === 'shader' ? 'GLSL ES 1.00' : 'TypeScript 5.8'}</span>
            <span className="text-[#A5A196]">0 errors · Interactive sync</span>
          </div>
        </div>

        {/* RIGHT 5 COLS: Real Interactive Live Preview Stage */}
        <div className="flex flex-col justify-between bg-[#11110F]/82 p-5 sm:p-6 lg:col-span-5">
          {tab === 'edge' && (
            <div className="flex h-full flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono-data text-[11px] tracking-[0.08em] text-[#EB5E28] uppercase">
                  <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Live Edge Output</span>
                </div>
                <button
                  type="button"
                  onClick={handlePingEdge}
                  className="pressable inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 rounded-full border border-[rgba(235,94,40,0.45)] bg-[#EB5E28]/14 px-3 font-mono-data text-[11px] font-medium text-[#F4F1EA] hover:bg-[#EB5E28] hover:text-[#0B0B0A]"
                >
                  <Zap className="h-3 w-3" aria-hidden="true" />
                  <span>Ping Edge</span>
                </button>
              </div>

              {/* Selectable Cloudflare PoP Pills */}
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-2">
                {EDGE_REGIONS.map((r, i) => {
                  const selected = i === regionIdx;
                  return (
                    <button
                      key={r.code}
                      type="button"
                      onClick={() => handleSelectRegion(i)}
                      className={`pressable flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-left font-mono-data text-xs ${
                        selected
                          ? 'border-[#EB5E28] bg-[#EB5E28]/14 text-[#F4F1EA]'
                          : 'border-[rgba(244,241,234,0.1)] bg-[#0B0B0A]/80 text-[#A5A196] hover:border-[rgba(244,241,234,0.24)] hover:text-[#F4F1EA]'
                      }`}
                    >
                      <span className="font-semibold">{r.code}</span>
                      <span className={selected ? 'text-[#F47442]' : 'text-[#7C786E]'}>
                        {r.baseMs}ms
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Real-time Latency Sparkline */}
              <div className="rounded-xl border border-[rgba(244,241,234,0.1)] bg-[#0B0B0A]/84 p-3.5">
                <div className="mb-2 flex items-center justify-between font-mono-data text-[11px]">
                  <span className="text-[#A5A196]">{activeRegion.city} PoP</span>
                  <span className="text-[#4ADE80]">
                    {latencySeries[latencySeries.length - 1]}ms · {activeRegion.hitRate} HIT
                  </span>
                </div>
                <svg
                  viewBox="0 0 220 52"
                  className="h-12 w-full overflow-visible"
                  role="img"
                  aria-label={`Live edge latency waveform for ${activeRegion.city}`}
                >
                  <line
                    x1="0"
                    y1="46"
                    x2="220"
                    y2="46"
                    stroke="rgba(244,241,234,0.08)"
                    strokeWidth="1"
                  />
                  <polyline
                    fill="none"
                    stroke="#EB5E28"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={sparklinePoints}
                  />
                </svg>
              </div>

              {/* Live Request Trace Log */}
              <div className="space-y-1.5 font-mono-data text-[11px]">
                {traces.map((tr) => (
                  <div
                    key={tr.id}
                    className="flex items-center justify-between rounded-md border border-[rgba(244,241,234,0.07)] bg-[#0B0B0A]/72 px-2.5 py-1.5"
                  >
                    <span className="flex items-center gap-2">
                      <span className="text-[#4ADE80]">{tr.status}</span>
                      <span className="text-[#A5A196]">{tr.region}</span>
                      <span className="text-[#7C786E]">{tr.cache}</span>
                    </span>
                    <span className="text-[#F4F1EA]">{tr.ms}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'spring' && (
            <div className="flex h-full flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono-data text-[11px] tracking-[0.08em] text-[#EB5E28] uppercase">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Live Spring Output</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playThock();
                    setSpringOn((p) => !p);
                  }}
                  className="pressable inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 rounded-full bg-[#EB5E28] px-3 font-mono-data text-[11px] font-semibold text-[#0B0B0A] hover:bg-[#F47442]"
                >
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  <span>Trigger</span>
                </button>
              </div>

              {/* Preset Selector */}
              <div className="grid grid-cols-3 gap-2">
                {SPRING_CONFIGS.map((cfg, i) => {
                  const selected = i === springIdx;
                  return (
                    <button
                      key={cfg.id}
                      type="button"
                      onClick={() => handleSelectSpring(i)}
                      className={`pressable cursor-pointer rounded-lg border px-2.5 py-2 text-center font-mono-data text-xs ${
                        selected
                          ? 'border-[#EB5E28] bg-[#EB5E28]/14 text-[#F4F1EA]'
                          : 'border-[rgba(244,241,234,0.1)] bg-[#0B0B0A]/80 text-[#A5A196] hover:text-[#F4F1EA]'
                      }`}
                    >
                      {cfg.label}
                    </button>
                  );
                })}
              </div>

              {/* Interactive Spring Track */}
              <div
                onClick={() => {
                  playThock();
                  setSpringOn((p) => !p);
                }}
                className="relative flex h-24 cursor-pointer items-center overflow-hidden rounded-xl border border-[rgba(244,241,234,0.1)] bg-[#0B0B0A]/86 px-5"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute right-7 left-7 h-px bg-[rgba(244,241,234,0.16)]"
                />
                <motion.div
                  animate={{
                    x: springOn ? 116 : 0,
                    scale: springOn ? 1.08 : 1,
                  }}
                  transition={
                    reduced
                      ? { duration: 0.15 }
                      : {
                          type: 'spring',
                          stiffness: activeSpring.stiffness,
                          damping: activeSpring.damping,
                          mass: activeSpring.mass,
                        }
                  }
                  whileTap={{ scale: 0.94 }}
                  className="relative z-10 flex h-11 w-24 items-center justify-center rounded-full border border-[#F47442]/60 bg-[#EB5E28] font-mono-data text-[11px] font-semibold text-[#0B0B0A] shadow-[0_8px_22px_rgba(235,94,40,0.34)] select-none"
                >
                  Tap Orb
                </motion.div>
              </div>

              {/* Step Response Curve */}
              <div className="rounded-xl border border-[rgba(244,241,234,0.1)] bg-[#0B0B0A]/80 p-3">
                <div className="mb-1.5 flex items-center justify-between font-mono-data text-[10.5px] text-[#A5A196]">
                  <span>Step Response Curve</span>
                  <span className="text-[#F4F1EA]">
                    k={activeSpring.stiffness} · c={activeSpring.damping}
                  </span>
                </div>
                <svg
                  viewBox="0 0 220 62"
                  className="h-14 w-full overflow-visible"
                  role="img"
                  aria-label="Live spring step response curve"
                >
                  <line
                    x1="0"
                    y1="16"
                    x2="220"
                    y2="16"
                    stroke="rgba(244,241,234,0.16)"
                    strokeDasharray="3 4"
                    strokeWidth="1"
                  />
                  <path
                    d={springPath}
                    fill="none"
                    stroke="#EB5E28"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </div>
          )}

          {tab === 'shader' && (
            <div className="flex h-full flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-mono-data text-[11px] tracking-[0.08em] text-[#EB5E28] uppercase">
                  <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Live 3D Stage Control</span>
                </div>
                <button
                  type="button"
                  onClick={() => musicEngine.toggle()}
                  className="pressable inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 rounded-full border border-[rgba(244,241,234,0.18)] bg-[#0B0B0A]/85 px-3 font-mono-data text-[11px] text-[#F4F1EA] hover:border-[#EB5E28]"
                >
                  {musicPlaying ? (
                    <Pause className="h-3 w-3 text-[#EB5E28]" aria-hidden="true" />
                  ) : (
                    <Play className="h-3 w-3 text-[#EB5E28]" aria-hidden="true" />
                  )}
                  <span>{musicPlaying ? 'Audio Sync ON' : 'Sync Music'}</span>
                </button>
              </div>

              {/* Real-time Background 3D Lighting Mood Switcher */}
              <div className="space-y-2">
                <p className="text-xs text-[#A5A196]">
                  Switch live lighting directly on the 3D sculpture behind this page:
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1">
                  {SHADER_MOODS.map((m) => {
                    const selected = m.id === mood;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleSelectMood(m.id)}
                        className={`pressable flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 font-mono-data text-xs ${
                          selected
                            ? 'border-[#EB5E28] bg-[#EB5E28]/14 text-[#F4F1EA]'
                            : 'border-[rgba(244,241,234,0.1)] bg-[#0B0B0A]/80 text-[#A5A196] hover:text-[#F4F1EA]'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: m.swatch }}
                            aria-hidden="true"
                          />
                          <span>{m.label}</span>
                        </span>
                        <span className="text-[10.5px] text-[#7C786E]">
                          {selected ? 'ACTIVE' : 'APPLY'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Live 20-bar Audio-Reactive Spectrum */}
              <div className="rounded-xl border border-[rgba(244,241,234,0.1)] bg-[#0B0B0A]/86 p-3.5">
                <div className="mb-2.5 flex items-center justify-between font-mono-data text-[10.5px] text-[#A5A196]">
                  <span>WebAudio · uAudio={audioEnergy.toFixed(2)}</span>
                  <span className="text-[#F4F1EA]">17K tris · MSAA</span>
                </div>
                <div className="flex h-12 items-end gap-1" aria-hidden="true">
                  {bars.map((val, idx) => (
                    <span
                      key={idx}
                      className="flex-1 rounded-t-sm bg-gradient-to-t from-[#EB5E28] to-[#F4F1EA]"
                      style={{
                        height: `${Math.round(val * 100)}%`,
                        opacity: 0.45 + val * 0.55,
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function CodeLine({
  n,
  active = false,
  children,
}: {
  n: number;
  active?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={`flex items-start gap-4 rounded-sm px-2 py-0.5 ${
        active ? 'border-l-2 border-[#EB5E28] bg-[#EB5E28]/[0.08]' : 'border-l-2 border-transparent'
      }`}
    >
      <span className="w-5 shrink-0 select-none text-right text-[11px] text-[#5B5850]">
        {String(n).padStart(2, '0')}
      </span>
      <span className="whitespace-pre">{children}</span>
    </div>
  );
}
