import { useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react';
import { ArrowDownRight, Check, Copy } from 'lucide-react';
import { MARQUEE_ITEMS, SITE_META } from '../data/portfolio';
import {
  getStudioShaderMood,
  setStudioShaderMood,
  type StudioShaderMood,
} from './SpatialDepthBackground';
import { playClick } from '../utils/sound';

interface HeroProps {
  onCopyEmail: () => void;
}

const LIGHT_MODES: Array<{ id: StudioShaderMood; label: string; dot: string }> = [
  { id: 'molten', label: 'Molten', dot: '#EB5E28' },
  { id: 'alabaster', label: 'Chrome', dot: '#F4F1EA' },
  { id: 'ember', label: 'Ember', dot: '#FF8547' },
];

export function Hero({ onCopyEmail }: HeroProps) {
  const [copied, setCopied] = useState(false);
  const [mood, setMood] = useState<StudioShaderMood>(() => getStudioShaderMood());
  const shouldReduceMotion = useReducedMotion();

  // Subtle spring-damped magnetic response on primary CTA (pointer-fine only)
  const btnX = useMotionValue(0);
  const btnY = useMotionValue(0);
  const smoothX = useSpring(btnX, { stiffness: 320, damping: 24 });
  const smoothY = useSpring(btnY, { stiffness: 320, damping: 24 });

  const handleMagneticMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    if (shouldReduceMotion || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.16;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
    btnX.set(Math.max(-8, Math.min(8, dx)));
    btnY.set(Math.max(-6, Math.min(6, dy)));
  };

  const handleMagneticLeave = () => {
    btnX.set(0);
    btnY.set(0);
  };

  const handleCopy = () => {
    onCopyEmail();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleSelectMood = (next: StudioShaderMood) => {
    playClick();
    setMood(next);
    setStudioShaderMood(next);
  };

  return (
    <section
      id="top"
      className="relative flex min-h-[100svh] flex-col justify-between overflow-x-clip border-b border-[rgba(244,241,234,0.11)] pt-20"
    >
      {/* Top-right subtle 3D Stage Lighting Switcher — completely clear of bottom-right music player */}
      <div className="relative z-10 mx-auto flex w-full max-w-[1380px] justify-end px-5 pt-4 sm:px-8 lg:px-12">
        <div
          role="group"
          aria-label="3D sculpture lighting material"
          className="hero-decoration-fade inline-flex items-center gap-1 rounded-full border border-[rgba(244,241,234,0.13)] bg-[#0E0E0C]/82 p-1"
          style={{ '--delay': '220ms' } as React.CSSProperties}
        >
          {LIGHT_MODES.map((item) => {
            const active = mood === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectMood(item.id)}
                aria-pressed={active}
                className={`pressable inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 font-mono-data text-[11px] transition-colors ${
                  active
                    ? 'bg-[#1F1E1A] text-[#F4F1EA]'
                    : 'text-[#8C887E] hover:text-[#F4F1EA]'
                }`}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{
                    backgroundColor: item.dot,
                    opacity: active ? 1 : 0.45,
                  }}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Open upper-center 3D architectural stage — lets the full native-res 3D sculpture breathe unobstructed */}
      <div
        aria-hidden="true"
        className="pointer-events-none flex-1 min-h-[22vh] sm:min-h-[30vh] lg:min-h-[38vh]"
      />

      {/* Lower-third Editorial Composition anchored cleanly above the fold */}
      <div className="relative z-10 w-full">
        {/* Subtle bottom gradient veil so headline & copy stay ultra-crisp over the live 3D sculpture */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-24 bottom-0 bg-gradient-to-t from-[#080807]/82 via-[#080807]/42 to-transparent"
        />

        <div className="relative mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 items-end gap-8 pb-8 lg:grid-cols-12 lg:gap-12 lg:pb-10">
            <div className="lg:col-span-8">
              <h1 className="font-display text-[clamp(2.85rem,7.4vw,6rem)] leading-[0.94] font-bold tracking-[-0.034em] text-[#F4F1EA]">
                <span className="block overflow-hidden pb-1">
                  <span
                    className="hero-line-reveal block"
                    style={{ '--delay': '0ms' } as React.CSSProperties}
                  >
                    Full-stack systems
                  </span>
                </span>
                <span className="block overflow-hidden pb-1">
                  <span
                    className="hero-line-reveal block"
                    style={{ '--delay': '95ms' } as React.CSSProperties}
                  >
                    with studio craft<span className="text-[#EB5E28]">.</span>
                  </span>
                </span>
              </h1>
            </div>

            <div
              className="hero-support-enter space-y-6 lg:col-span-4 lg:pb-2"
              style={{ '--delay': '160ms' } as React.CSSProperties}
            >
              <p className="max-w-[42ch] text-base leading-[1.62] text-[#C6C2B7] sm:text-[17px]">
                I am <strong className="font-semibold text-[#F4F1EA]">{SITE_META.name}</strong> — a
                Full-Stack &amp; Creative Developer engineering resilient cloud platforms, 120fps
                WebGPU interfaces, and tactile motion systems.
              </p>

              {/* Primary & Secondary Actions (max 2 actions on first screen) */}
              <div className="flex flex-wrap items-center gap-3">
                <motion.a
                  href="#work"
                  style={{ x: smoothX, y: smoothY }}
                  onPointerMove={handleMagneticMove}
                  onPointerLeave={handleMagneticLeave}
                  className="pressable inline-flex min-h-[46px] cursor-pointer items-center gap-2.5 rounded-full bg-[#EB5E28] px-6 text-sm font-semibold text-[#0B0B0A] hover:bg-[#F47442]"
                >
                  <span>Explore Selected Work</span>
                  <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
                </motion.a>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="pressable inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-full border border-[rgba(244,241,234,0.2)] bg-[#11110F]/86 px-5 text-sm font-medium text-[#F4F1EA] hover:border-[rgba(244,241,234,0.4)] hover:bg-[#1B1B18]"
                >
                  <span className="relative flex h-4 w-4 items-center justify-center">
                    {copied ? (
                      <Check className="h-4 w-4 text-[#4ADE80]" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-[#A5A196]" aria-hidden="true" />
                    )}
                  </span>
                  <span className="transition-[opacity,filter] duration-200">
                    {copied ? 'Email Copied' : SITE_META.email}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Grounded Studio Telemetry Bar */}
          <div
            className="hero-decoration-fade flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-[rgba(244,241,234,0.12)] py-4 text-xs"
            style={{ '--delay': '240ms' } as React.CSSProperties}
          >
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
              <span className="flex items-center gap-2.5 text-[#F4F1EA]">
                <span className="h-2 w-2 rounded-full bg-[#4ADE80]" aria-hidden="true" />
                <span className="font-medium">{SITE_META.availability}</span>
              </span>
              <span className="font-mono-data text-[#A5A196]">
                Based in {SITE_META.location} · Shipping Globally
              </span>
            </div>

            <span className="font-mono-data hidden text-[#A5A196] md:inline">
              120fps WebGPU · 2.4M spans/s · 0.00 CLS
            </span>
          </div>
        </div>

        {/* Discipline Marquee Strip anchoring bottom edge of 100svh */}
        <div
          className="marquee-wrap relative z-10 overflow-hidden border-t border-[rgba(244,241,234,0.11)] bg-[#0B0B0A]/86 py-3.5"
          aria-label="Core engineering disciplines"
        >
          <div className="marquee-track">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex shrink-0 items-center" aria-hidden={dup === 1}>
                {MARQUEE_ITEMS.map((item) => (
                  <div key={`${dup}-${item}`} className="flex items-center">
                    <span className="font-mono-data px-6 text-xs tracking-[0.06em] text-[#A5A196] uppercase">
                      {item}
                    </span>
                    <span className="h-1 w-1 rounded-full bg-[#EB5E28]" aria-hidden="true" />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
