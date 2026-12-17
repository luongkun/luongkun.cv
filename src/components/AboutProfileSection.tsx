import { useEffect, useRef, useState } from 'react';
import { useInView } from 'motion/react';
import { ArrowUpRight, Eye, FileText, Github, Heart, Terminal } from 'lucide-react';
import { SITE_META } from '../data/portfolio';
import { useLanyard, type DiscordStatus } from '../hooks/useLanyard';
import type { SiteStatsState } from '../hooks/useSiteStats';
import { DiscordServerCard } from './DiscordServerCard';
import { LiveActivityAndGithub } from './LiveActivityAndGithub';
import { playClick } from '../utils/sound';

interface AboutProfileSectionProps {
  onOpenResume: () => void;
  onCopyDiscordInvite: () => void;
  siteStats: SiteStatsState;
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

const STATUS_META: Record<
  DiscordStatus,
  { label: string; dotColor: string; ringLabel: string }
> = {
  online: { label: 'Online', dotColor: '#23A55A', ringLabel: 'Discord: Online' },
  idle: { label: 'Idle', dotColor: '#F0B232', ringLabel: 'Discord: Idle' },
  dnd: { label: 'Do Not Disturb', dotColor: '#F23F43', ringLabel: 'Discord: Do Not Disturb' },
  offline: { label: 'Offline', dotColor: '#7C786E', ringLabel: 'Discord: Offline' },
};

/**
 * Gaming-Bio / Creator Profile Section:
 * - Left: Terminal typewriter heading + word-by-word reveal bio + animated quartic stat counters.
 * - Right: Creator ID Card with realtime Discord avatar + decoration + presence synced via Lanyard.
 */
export function AboutProfileSection({
  onOpenResume,
  onCopyDiscordInvite,
  siteStats,
}: AboutProfileSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef, { once: true, margin: '-90px' });

  const lanyard = useLanyard(SITE_META.discordId);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [decorationFailed, setDecorationFailed] = useState(false);

  // Reset error guards whenever Lanyard pushes a fresh realtime avatar / decoration hash
  useEffect(() => {
    setAvatarFailed(false);
  }, [lanyard.avatarUrl]);

  useEffect(() => {
    setDecorationFailed(false);
  }, [lanyard.decorationUrl]);

  const fullPrompt = `hello, I'm ${SITE_META.name}`;
  const [typedText, setTypedText] = useState('');
  const [cursorDone, setCursorDone] = useState(false);
  const [counts, setCounts] = useState<number[]>(PROFILE_STATS.map(() => 0));

  // Terminal typewriter animation on first view
  useEffect(() => {
    if (!inView) return;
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
  }, [inView, fullPrompt]);

  // Ease-out quartic stat counters
  useEffect(() => {
    if (!inView) return;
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
  }, [inView]);

  // Direct DOM spotlight coordinate update (zero React re-renders)
  const handleSpotlightMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const statusInfo = STATUS_META[lanyard.status];
  const avatarSrc =
    !avatarFailed && lanyard.avatarUrl ? lanyard.avatarUrl : '/images/hero-studio.jpg';
  const showDecoration = !decorationFailed && Boolean(lanyard.decorationUrl);

  const idSpecs = [
    { label: 'Handle', value: SITE_META.handle },
    { label: 'Discord', value: lanyard.username ? `@${lanyard.username}` : 'Syncing…' },
    {
      label: 'Presence',
      value: lanyard.activityText || statusInfo.label,
    },
    { label: 'Base', value: 'Ho Chi Minh City' },
  ];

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
          <div className="space-y-3">
            <h2
              id="about-heading"
              className="font-display text-[clamp(2.25rem,5vw,4rem)] leading-[0.98] font-bold tracking-[-0.03em] text-[#F4F1EA]"
            >
              Profile &amp; Dossier
            </h2>
            <p className="max-w-[48ch] text-base text-[#A5A196]">
              The builder behind the systems — engineering discipline paired with interactive studio
              craft.
            </p>
          </div>

          {/* Live Global Edge Views & Tactile Respect Pill (Cloudflare KV) */}
          <div className="flex flex-wrap items-center gap-2.5 self-start md:self-end">
            <div
              className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-[rgba(244,241,234,0.14)] bg-[#131311]/86 px-3.5 font-mono-data text-xs text-[#D4D0C5]"
              title="Live global visits persisted on Cloudflare KV"
            >
              <Eye className="h-3.5 w-3.5 text-[#A5A196]" aria-hidden="true" />
              <span>{siteStats.views !== null ? siteStats.views.toLocaleString() : '—'} views</span>
            </div>

            <button
              type="button"
              onClick={siteStats.sendRespect}
              disabled={siteStats.userRespects >= siteStats.maxUserRespects}
              title={
                siteStats.userRespects >= siteStats.maxUserRespects
                  ? 'Thanks for the love (10/10 sent)'
                  : 'Send Respect (live global counter)'
              }
              className={`pressable group inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full border px-4 font-mono-data text-xs font-medium transition-colors disabled:cursor-default ${
                siteStats.userRespects > 0
                  ? 'border-[#EB5E28]/60 bg-[#EB5E28]/16 text-[#F4F1EA]'
                  : 'border-[rgba(244,241,234,0.16)] bg-[#131311]/86 text-[#F4F1EA] hover:border-[#EB5E28]'
              }`}
            >
              <Heart
                className={`h-3.5 w-3.5 transition-transform duration-150 group-active:scale-125 ${
                  siteStats.userRespects > 0 ? 'fill-[#EB5E28] text-[#EB5E28]' : 'text-[#EB5E28]'
                }`}
                aria-hidden="true"
              />
              <span>
                {siteStats.respects !== null ? siteStats.respects.toLocaleString() : '—'}
              </span>
              <span className="text-[#A5A196]">
                {siteStats.userRespects >= siteStats.maxUserRespects ? 'Max ♥' : 'Respect'}
              </span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
          {/* Left 7 cols: Terminal Bio Card + Live Stat Counters */}
          <div
            onPointerMove={handleSpotlightMove}
            className="spotlight-card depth-surface flex flex-col justify-between rounded-2xl border border-[rgba(244,241,234,0.13)] p-6 sm:p-8 lg:col-span-7"
          >
            <div className="relative z-10 space-y-6">
              {/* Terminal typed line */}
              <div className="inline-flex items-center gap-2 font-mono-data text-xs tracking-[0.14em] text-[#EB5E28] uppercase sm:text-sm">
                <Terminal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{typedText}</span>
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
                          style={{ transitionDelay: `${delayMs}ms` }}
                          className={`bio-word ${inView ? 'is-visible' : ''}`}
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

          {/* Right 5 cols: Creator / Gamer ID Card with Realtime Lanyard Discord Avatar */}
          <aside
            onPointerMove={handleSpotlightMove}
            className="spotlight-card depth-surface-card flex flex-col justify-between rounded-2xl border border-[rgba(244,241,234,0.15)] p-6 sm:p-8 lg:col-span-5"
          >
            {/* Card Top Telemetry */}
            <div className="relative z-10 flex items-center justify-between font-mono-data text-[11px] tracking-[0.12em] text-[#A5A196] uppercase">
              <span className="flex items-center gap-2 text-[#F4F1EA]" title={statusInfo.ringLabel}>
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: statusInfo.dotColor }}
                  aria-hidden="true"
                />
                <span>{lanyard.connected ? `LIVE · ${lanyard.status.toUpperCase()}` : 'ID · LK-2026'}</span>
              </span>
              <span>HO CHI MINH CITY, VN</span>
            </div>

            {/* Center Realtime Discord Avatar + Rotating Halo Ring + Discord Decoration */}
            <div className="relative z-10 my-7 flex flex-col items-center text-center">
              <div className="avatar-orbit-wrap relative h-32 w-32">
                <div className="avatar-orbit-ring" aria-hidden="true" />
                <div className="relative h-full w-full overflow-hidden rounded-full border border-[rgba(244,241,234,0.2)] bg-[#0B0B0A]">
                  <img
                    src={avatarSrc}
                    alt={`${SITE_META.name} Discord avatar`}
                    onError={() => setAvatarFailed(true)}
                    className="h-full w-full object-cover object-center transition-transform duration-700 hover:scale-105"
                  />
                </div>

                {/* Live Discord Avatar Decoration Overlay (when equipped) */}
                {showDecoration && lanyard.decorationUrl && (
                  <img
                    src={lanyard.decorationUrl}
                    alt=""
                    aria-hidden="true"
                    onError={() => setDecorationFailed(true)}
                    className="pointer-events-none absolute -inset-[10%] z-10 h-[120%] w-[120%] max-w-none object-contain"
                  />
                )}

                {/* Live Discord Presence Status Pill on bottom-right rim */}
                <span
                  title={statusInfo.ringLabel}
                  aria-label={statusInfo.ringLabel}
                  className="absolute right-1 bottom-1 z-20 flex h-6 w-6 items-center justify-center rounded-full border-[3px] border-[#131311]"
                  style={{ backgroundColor: statusInfo.dotColor }}
                >
                  {lanyard.status === 'dnd' && (
                    <span className="h-[2.5px] w-2.5 rounded-full bg-[#131311]" aria-hidden="true" />
                  )}
                </span>
              </div>

              <h3 className="font-display mt-5 text-2xl font-bold tracking-[-0.03em] text-[#F4F1EA] sm:text-3xl">
                {SITE_META.name}
              </h3>
              <p className="mt-1 text-sm text-[#A5A196]">{SITE_META.role}</p>
            </div>

            {/* Key-Value Identity Spec Ledger */}
            <div className="relative z-10 space-y-5">
              <dl className="divide-y divide-[rgba(244,241,234,0.1)] border-y border-[rgba(244,241,234,0.1)] text-xs">
                {idSpecs.map((row) => (
                  <div key={row.label} className="flex items-center justify-between gap-4 py-2.5">
                    <dt className="font-mono-data shrink-0 text-[#A5A196]">{row.label}</dt>
                    <dd className="truncate text-right font-medium text-[#F4F1EA]">{row.value}</dd>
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
                  className="pressable inline-flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-full border border-[rgba(244,241,234,0.18)] bg-[#0B0B0A]/82 px-4 text-xs font-medium text-[#F4F1EA] hover:border-[#EB5E28]"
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

        {/* Realtime Lanyard Spotify / Activity + Live Edge-Cached GitHub Contributions */}
        <LiveActivityAndGithub lanyard={lanyard} />

        {/* Realtime Synced Discord Server Community Invite Card */}
        <DiscordServerCard onCopyInvite={onCopyDiscordInvite} />
      </div>
    </section>
  );
}
