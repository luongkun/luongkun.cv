import { useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { ArrowDownRight, Check, Copy } from 'lucide-react';
import { MARQUEE_ITEMS, SITE_META } from '../data/portfolio';
import { AmbientStudioCanvas } from './AmbientStudioCanvas';

interface HeroProps {
  onCopyEmail: () => void;
}

export function Hero({ onCopyEmail }: HeroProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const shouldReduceMotion = useReducedMotion();

  // Scroll-linked subtle parallax on the studio hero plate (compositor transform only)
  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ['start end', 'end start'],
  });
  const imageY = useTransform(scrollYProgress, [0, 1], shouldReduceMotion ? ['0%', '0%'] : ['-4%', '5%']);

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

  return (
    <section
      id="top"
      className="relative overflow-x-clip border-b border-[rgba(244,241,234,0.11)] pt-24 pb-0 sm:pt-28"
    >
      <AmbientStudioCanvas />

      <div className="relative z-10 mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
        {/* Top editorial grid: Headline left, thesis + actions right */}
        <div className="grid grid-cols-1 items-end gap-8 pb-10 lg:grid-cols-12 lg:gap-12 lg:pb-12">
          <div className="lg:col-span-8">
            <h1 className="font-display text-[clamp(2.75rem,7.2vw,5.75rem)] leading-[0.95] font-bold tracking-[-0.032em] text-[#F4F1EA]">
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
            <p className="max-w-[42ch] text-base leading-[1.6] text-[#A5A196] sm:text-[17px]">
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
                className="pressable inline-flex min-h-[46px] cursor-pointer items-center gap-2 rounded-full border border-[rgba(244,241,234,0.18)] bg-[#131311] px-5 text-sm font-medium text-[#F4F1EA] hover:border-[rgba(244,241,234,0.36)] hover:bg-[#1B1B18]"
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

        {/* Full-width Studio Visual Plate with Curtain Reveal */}
        <div
          ref={stageRef}
          className="relative overflow-hidden rounded-t-2xl border border-b-0 border-[rgba(244,241,234,0.12)] bg-[#131311]"
        >
          <div className="hero-curtain-reveal relative aspect-[16/9] max-h-[540px] w-full overflow-hidden">
            <motion.img
              src="/images/hero-studio.jpg"
              alt="Sculpted matte-black anodized aluminum and basalt monolith blocks lit by directional warm vermilion studio lighting"
              style={{ y: imageY }}
              fetchPriority="high"
              className="h-[112%] w-full object-cover object-center"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0A]/80 via-transparent to-[#0B0B0A]/20"
            />
          </div>

          {/* Grounded architectural telemetry strip inside hero plate */}
          <div
            className="hero-decoration-fade grid grid-cols-1 gap-4 border-t border-[rgba(244,241,234,0.11)] bg-[#0F0F0D]/95 px-5 py-4 text-xs sm:grid-cols-3 sm:px-7"
            style={{ '--delay': '260ms' } as React.CSSProperties}
          >
            <div className="flex items-center gap-2.5 text-[#F4F1EA]">
              <span className="h-2 w-2 rounded-full bg-[#4ADE80]" aria-hidden="true" />
              <span className="font-medium">{SITE_META.availability}</span>
            </div>
            <div className="font-mono-data text-[#A5A196] sm:text-center">
              Based in {SITE_META.location} · Shipping Globally
            </div>
            <div className="font-mono-data text-[#A5A196] sm:text-right">
              120fps WebGPU · 2.4M spans/s · 0.00 CLS
            </div>
          </div>
        </div>
      </div>

      {/* Discipline Marquee Strip */}
      <div
        className="marquee-wrap relative z-10 overflow-hidden border-t border-[rgba(244,241,234,0.11)] bg-[#0E0E0C] py-3.5"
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
    </section>
  );
}
