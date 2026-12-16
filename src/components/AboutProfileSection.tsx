import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'motion/react';
import { ArrowUpRight, FileText, Github, Terminal } from 'lucide-react';
import { SITE_META } from '../data/portfolio';
import { playClick } from '../utils/sound';

interface AboutProfileSectionProps {
  onOpenResume: () => void;
}

const BIO_PARAGRAPHS = [
  'I build full-stack web products where backend systems discipline and tactile visual craft live in the same mind — from distributed Go & ClickHouse telemetry pipelines to 120Hz WebGPU editors.',
  'Over the past five years, I have engineered production platforms across developer tools, cloud infrastructure, and editorial commerce — always optimizing for zero layout shift, real spring physics, and sub-second edge speed.',
  'Whether shipping an interactive studio launch or architecting an edge worker cluster on Cloudflare, every unseen detail compounds into software people remember.',
];

const PROFILE_STATS = [
  { target: 5, suffix: '+', label: 'Years Shipping' },
  { target: 120, suffix: 'Hz', label: 'Motion Budget' },
  { target: 40, suffix: 'K+', label: 'Active Builders' },
  { target: 99, suffix: '%', label: 'Lighthouse Perf' },
];

const ID_SPECS = [
  { label: 'Handle', value: 'luongkun.cv' },
  { label: 'Focus', value: 'Full-Stack & Motion' },
  { label: 'Base', value: 'Ho Chi Minh City' },
  { label: 'Since', value: '2021' },
];

/**
 * Gaming-Bio / Creator Profile Section:
 * - Left: Terminal typewriter heading + word-by-word reveal bio + animated quartic stat counters.
 * - Right: Rotating conic-halo Creator ID Card with sculptural avatar, specs, and pointer spotlight.
 */
export function AboutProfileSection({ onOpenResume }: AboutProfileSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef, { once: true, margin: '-90px' });
  const reduced = useReducedMotion();

  const fullPrompt = `hello, I'm ${SITE_META.name}`;
  const [typedText, setTypedText] = useState(reduced ? fullPrompt : '');
  const [cursorDone, setCursorDone] = useState(Boolean(reduced));
  const [counts, setCounts] = useState<number[]>(
    reduced ? PROFILE_STATS.map((s) => s.target) : PROFILE_STATS.map(() => 0)
  );

  // Terminal typewriter animation on first view
  useEffect(() => {
    if (!inView || reduced) return;
    let i = 0;
    const timer = window.setInterval(() => {
      i += 1;
      setTypedText(fullPrompt.slice(0, i));
      if (i >= fullPrompt.length) {
        window.clearInterval(timer);
        window.setTimeout(() => setCursorDone(true), 1200);
      }
    }, 52);
    return () => window.clearInterval(timer);
  }, [inView, reduced, fullPrompt]);

  // Ease-out quartic stat counters
  useEffect(() => {
    if (!inView || reduced) return;
    const start = performance.now();
    const duration = 1350;
    let raf = 0;

    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 4);
      setCounts(PROFILE_STATS.map((s) => Math.round(s.target * eased)));
      if (p < 1) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduced]);

  // Direct DOM spotlight coordinate update (zero React re-renders)
  const handleSpotlightMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  let runningWordIdx = 0;

  return (
    <section
      id="about"
      ref={sectionRef}
      className="border-b border-[rgba(244,241,234,0.11)] py-24 sm:py-28"
      aria-labelledby="about-heading"
    >
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
        <div className="mb-12 flex flex-col justify-between gap-5 border-b border-[rgba(244,241,234,0.11)] pb-7 md:flex-row md:items-end">
          <h2
            id="about-heading"
            className="font-display text-[clamp(2.25rem,5vw,4rem)] leading-[0.98] font-bold tracking-[-0.03em] text-[#F4F1EA]"
          >
            Profile &amp; Dossier
          </h2>
          <p className="max-w-[44ch] text-base text-[#A5A196]">
            The builder behind the systems — engineering discipline paired with interactive studio
            craft.
          </p>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          {/* Left 7 cols: Terminal Bio Card + Live Stat Counters */}
          <div
            onPointerMove={handleSpotlightMove}
            className="spotlight-card flex flex-col justify-between rounded-2xl border border-[rgba(244,241,234,0.12)] bg-[#131311] p-6 sm:p-8 lg:col-span-7"
          >
            <div className="relative z-10 space-y-6">
              {/* Terminal typed line */}
              <div className="inline-flex items-center gap-2 font-mono-data text-xs tracking-[0.14em] text-[#EB5E28] uppercase sm:text-sm">
                <Terminal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>&gt; {typedText}</span>
                <span
                  aria-hidden="true"
                  className={`inline-block h-4 w-2 bg-[#EB5E28] align-middle ${
                    cursorDone ? 'opacity-0 transition-opacity duration-500' : 'animate-pulse'
                  }`}
                />
              </div>

              {/* Word-by-word animated bio paragraphs */}
              <div className="space-y-4 text-[15.5px] leading-[1.72] text-[#D4D0C5] sm:text-base">
                {BIO_PARAGRAPHS.map((para, pIdx) => (
                  <p key={pIdx}>
                    {para.split(' ').map((word, wIdx) => {
                      const idx = runningWordIdx++;
                      const delayMs = Math.min(idx * 18, 950);
                      return (
                        <span
                          key={`${pIdx}-${wIdx}`}
                          style={
                            !reduced ? { transitionDelay: `${delayMs}ms` } : undefined
                          }
                          className={`bio-word ${inView || reduced ? 'is-visible' : ''}`}
                        >
                          {word}{' '}
                        </span>
                      );
                    })}
                  </p>
                ))}
              </div>
            </div>

            {/* 4-Column Animated Quartic Counters */}
            <dl className="relative z-10 mt-8 grid grid-cols-2 gap-4 border-t border-[rgba(244,241,234,0.11)] pt-6 sm:grid-cols-4">
              {PROFILE_STATS.map((stat, idx) => (
                <div key={stat.label}>
                  <dd className="font-display tabular-nums text-2xl font-bold tracking-[-0.03em] text-[#F4F1EA] sm:text-3xl">
                    {counts[idx]}
                    <span className="text-[#EB5E28]">{stat.suffix}</span>
                  </dd>
                  <dt className="font-mono-data mt-1 text-[11px] tracking-[0.06em] text-[#A5A196] uppercase">
                    {stat.label}
                  </dt>
                </div>
              ))}
            </dl>
          </div>

          {/* Right 5 cols: Creator / Gamer ID Card with Rotating Conic Halo Ring */}
          <aside
            onPointerMove={handleSpotlightMove}
            className="spotlight-card flex flex-col justify-between rounded-2xl border border-[rgba(244,241,234,0.14)] bg-gradient-to-b from-[#171614] to-[#10100E] p-6 sm:p-8 lg:col-span-5"
          >
            {/* Card Top Telemetry */}
            <div className="relative z-10 flex items-center justify-between font-mono-data text-[11px] tracking-[0.12em] text-[#A5A196] uppercase">
              <span className="flex items-center gap-2 text-[#F4F1EA]">
                <span className="h-2 w-2 rounded-full bg-[#4ADE80]" aria-hidden="true" />
                ID · LK-2026
              </span>
              <span>HO CHI MINH CITY, VN</span>
            </div>

            {/* Center Rotating Halo Avatar + Handle */}
            <div className="relative z-10 my-7 flex flex-col items-center text-center">
              <div className="avatar-orbit-wrap relative h-32 w-32">
                <div className="avatar-orbit-ring" aria-hidden="true" />
                <div className="relative h-full w-full overflow-hidden rounded-full border border-[rgba(244,241,234,0.2)] bg-[#0B0B0A]">
                  <img
                    src="/images/hero-studio.jpg"
                    alt="Luong Kun studio sculptural emblem"
                    className="h-full w-full scale-125 object-cover object-center transition-transform duration-700 hover:scale-135"
                  />
                  {/* Subtle centered monogram watermark on avatar */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#0B0B0A]/28"
                  >
                    <svg width="34" height="34" viewBox="0 0 16 16" fill="none">
                      <path d="M3 2.5H5.5V11H12.5V13.5H3V2.5Z" fill="#F4F1EA" />
                      <circle cx="11.5" cy="4.5" r="2.1" fill="#EB5E28" />
                    </svg>
                  </span>
                </div>
              </div>

              <h3 className="font-display mt-5 text-2xl font-bold tracking-[-0.03em] text-[#F4F1EA] sm:text-3xl">
                {SITE_META.name}
              </h3>
              <p className="mt-1 text-sm text-[#A5A196]">{SITE_META.role}</p>
            </div>

            {/* Key-Value Identity Spec Ledger */}
            <div className="relative z-10 space-y-5">
              <dl className="divide-y divide-[rgba(244,241,234,0.1)] border-y border-[rgba(244,241,234,0.1)] text-xs">
                {ID_SPECS.map((row) => (
                  <div key={row.label} className="flex items-center justify-between py-2.5">
                    <dt className="font-mono-data text-[#A5A196]">{row.label}</dt>
                    <dd className="font-medium text-[#F4F1EA]">{row.value}</dd>
                  </div>
                ))}
              </dl>

              {/* Quick Actions */}
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={SITE_META.github}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => playClick()}
                  className="pressable inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-full border border-[rgba(244,241,234,0.18)] bg-[#0B0B0A] px-4 text-xs font-medium text-[#F4F1EA] hover:border-[#EB5E28]"
                >
                  <Github className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>GitHub</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#EB5E28]" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={onOpenResume}
                  className="pressable inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-full bg-[#EB5E28] px-4 text-xs font-semibold text-[#0B0B0A] hover:bg-[#F47442]"
                >
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Open CV / PDF</span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
