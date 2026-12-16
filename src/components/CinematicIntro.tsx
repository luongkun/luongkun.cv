import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { SITE_META } from '../data/portfolio';
import { musicEngine } from '../utils/musicEngine';

interface CinematicIntroProps {
  visible: boolean;
  onEnter: () => void;
}

interface BoltPath {
  pts: Array<[number, number]>;
  w: number;
}

interface Bolt {
  paths: BoltPath[];
  born: number;
  life: number;
  big: boolean;
}

interface Ember {
  x: number;
  y: number;
  r: number;
  s: number;
  d: number;
  a: number;
  warm: boolean;
}

const TITLE_CHARS = [...'LUONG KUN.'];
const STRIKE_TIMELINE: Array<[number, number, boolean]> = [
  [580, 0.22, false],
  [1280, 0.8, false],
  [1960, 0.38, false],
  [2650, 0.5, true],
];
const REEL_DURATION_MS = 4100;

function subdivideBolt(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  disp: number
): Array<[number, number]> {
  const pts: Array<[number, number]> = [[x1, y1]];
  const recurse = (ax: number, ay: number, bx: number, by: number, d: number) => {
    if (d < 3.2) {
      pts.push([bx, by]);
      return;
    }
    const mx = (ax + bx) / 2 + (Math.random() - 0.5) * d * 0.98;
    const my = (ay + by) / 2 + (Math.random() - 0.5) * d * 0.14;
    recurse(ax, ay, mx, my, d / 2);
    recurse(mx, my, bx, by, d / 2);
  };
  recurse(x1, y1, x2, y2, disp);
  return pts;
}

/**
 * Click-Gate -> 4.1s Video-Like Canvas Intro (Drifting Studio Embers + Fractal Vermilion Energy Arcs
 * + Character Title Reveal + Synchronized Ambient Music Start) -> Smooth Zoom-Through Exit.
 */
export function CinematicIntro({ visible, onEnter }: CinematicIntroProps) {
  const reduced = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [phase, setPhase] = useState<'gate' | 'playing'>('gate');
  const [titleHit, setTitleHit] = useState(false);
  const [barRunning, setBarRunning] = useState(false);

  const finishedRef = useRef(false);

  const finishIntro = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onEnter();
  };

  const beginReel = () => {
    if (phase !== 'gate') return;
    // Start procedural ambient studio music immediately on user gesture
    musicEngine.play();

    if (reduced) {
      finishIntro();
      return;
    }

    setPhase('playing');
    requestAnimationFrame(() => setBarRunning(true));
  };

  // Reset state whenever intro becomes visible (including Replay Intro)
  useEffect(() => {
    if (!visible) return;
    finishedRef.current = false;
    setPhase('gate');
    setTitleHit(false);
    setBarRunning(false);
  }, [visible]);

  // Body scroll lock & keyboard shortcuts
  useEffect(() => {
    if (!visible) return;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (phase === 'gate' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        beginReel();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        finishIntro();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [visible, phase, reduced]);

  // Real-time Canvas 2D cinematic reel (particles + fractal lightning + camera shake + flash)
  useEffect(() => {
    if (!visible || phase !== 'playing' || reduced) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let iw = window.innerWidth;
    let ih = window.innerHeight;
    let flakes: Ember[] = [];
    let bolts: Bolt[] = [];
    let flash = 0;
    let strikeIdx = 0;
    let rafId = 0;
    let active = true;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      iw = window.innerWidth;
      ih = window.innerHeight;
      canvas.width = Math.round(iw * dpr);
      canvas.height = Math.round(ih * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(200, Math.floor((iw * ih) / 7600));
      flakes = Array.from({ length: count }, () => {
        const z = Math.random();
        return {
          x: Math.random() * iw,
          y: Math.random() * ih,
          r: 0.55 + z * 2.1,
          s: 0.55 + z * 2.2,
          d: Math.random() * 6,
          a: 0.22 + z * 0.65,
          warm: Math.random() < 0.32,
        };
      });
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    const spawnStrike = (fx: number, big: boolean, now: number) => {
      const x0 = fx * iw + (Math.random() - 0.5) * 64;
      const x1 = big ? iw / 2 : x0 + (Math.random() - 0.5) * 170;
      const y1 = big ? ih * 0.52 : ih * (0.44 + Math.random() * 0.26);

      const main = subdivideBolt(x0, -12, x1, y1, ih * (big ? 0.2 : 0.15));
      const paths: BoltPath[] = [{ pts: main, w: big ? 2.7 : 1.6 }];

      main.forEach((pt, idx) => {
        if (idx > 3 && idx < main.length - 4 && Math.random() < (big ? 0.1 : 0.055)) {
          const dir = Math.random() < 0.5 ? -1 : 1;
          paths.push({
            pts: subdivideBolt(
              pt[0],
              pt[1],
              pt[0] + dir * ih * (0.1 + Math.random() * 0.18),
              pt[1] + ih * (0.12 + Math.random() * 0.18),
              ih * 0.07
            ),
            w: big ? 1.2 : 0.8,
          });
        }
      });

      bolts.push({ paths, born: now, life: big ? 680 : 390, big });
      flash = big ? 1.0 : 0.55;
      musicEngine.playLightningStrike(big);

      if (big) {
        setTitleHit(true);
        window.setTimeout(() => {
          if (active) flash = 0.82;
        }, 120);
        window.setTimeout(() => {
          if (active) flash = 0.45;
        }, 260);
      }
    };

    const drawBolt = (b: Bolt, now: number): boolean => {
      const age = now - b.born;
      const alpha = 1 - age / b.life;
      if (alpha <= 0) return false;
      const flicker = age % 115 < 58 ? 1 : 0.52;
      const a = alpha * flicker;

      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';

      for (const { pts, w } of b.paths) {
        const layers: Array<[number, string]> = [
          [w * 9.5, `rgba(235, 94, 40, ${0.18 * a})`],
          [w * 3.6, `rgba(244, 116, 66, ${0.55 * a})`],
          [w, `rgba(255, 248, 242, ${a})`],
        ];
        for (const [lw, stroke] of layers) {
          ctx.lineWidth = lw;
          ctx.strokeStyle = stroke;
          ctx.beginPath();
          pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
          ctx.stroke();
        }
      }
      return true;
    };

    const start = performance.now();

    const loop = (now: number) => {
      if (!active) return;
      const t = now - start;

      ctx.clearRect(0, 0, iw, ih);
      ctx.save();

      // Tactile micro camera shake on strike peaks
      if (flash > 0.38) {
        ctx.translate((Math.random() - 0.5) * flash * 7, (Math.random() - 0.5) * flash * 4.5);
      }

      // Drifting studio dust / ember particles
      const fadeIn = Math.min(1, t / 480);
      for (const f of flakes) {
        f.y += f.s;
        f.x += Math.sin(t / 780 + f.d) * 0.45 + 0.3;
        if (f.y > ih + 6) {
          f.y = -6;
          f.x = Math.random() * iw;
        }
        if (f.x > iw + 6) f.x = -6;

        ctx.globalAlpha = Math.min(1, f.a + flash * 0.45) * fadeIn;
        ctx.fillStyle = f.warm ? '#F47442' : '#F4F1EA';
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Spawn scripted energy strikes
      while (strikeIdx < STRIKE_TIMELINE.length && t >= STRIKE_TIMELINE[strikeIdx][0]) {
        const [, fx, big] = STRIKE_TIMELINE[strikeIdx++];
        spawnStrike(fx, big, now);
      }

      // Draw active fractal energy bolts with additive lighting
      ctx.globalCompositeOperation = 'lighter';
      bolts = bolts.filter((b) => drawBolt(b, now));
      ctx.globalCompositeOperation = 'source-over';

      // Studio rim flash wash
      if (flash > 0.01) {
        const grad = ctx.createRadialGradient(iw / 2, 0, 0, iw / 2, 0, ih * 1.05);
        grad.addColorStop(0, `rgba(255, 224, 204, ${flash * 0.42})`);
        grad.addColorStop(0.55, `rgba(235, 94, 40, ${flash * 0.16})`);
        grad.addColorStop(1, 'rgba(11, 11, 10, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(-24, -24, iw + 48, ih + 48);
        flash *= 0.89;
      }

      ctx.restore();

      if (t >= REEL_DURATION_MS) {
        finishIntro();
        return;
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);

    // Safety fallback timer in case background tab throttles rAF
    const safetyTimer = window.setTimeout(() => {
      if (active) finishIntro();
    }, 6200);

    return () => {
      active = false;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(safetyTimer);
      window.removeEventListener('resize', resize);
    };
  }, [visible, phase, reduced]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Studio intro — click anywhere to enter luongkun.cv"
          initial={{ opacity: 1 }}
          exit={
            reduced
              ? { opacity: 0, transition: { duration: 0.25 } }
              : { opacity: 0, transition: { duration: 0.85, ease: [0.77, 0, 0.175, 1] } }
          }
          style={{
            backgroundColor: '#0B0B0A',
            backgroundImage:
              'radial-gradient(125% 82% at 50% -10%, rgba(235, 94, 40, 0.19) 0%, rgba(20, 13, 11, 0.96) 36%, #0B0B0A 72%)',
          }}
          className="no-print fixed inset-0 z-[80] overflow-hidden bg-[#0B0B0A] text-[#F4F1EA] select-none"
        >
          {/* Real-time 60/120fps Canvas Stage */}
          <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />

          {/* STAGE 1: CLICK GATE (Pulsing crisp SVG ring + CLICK TO ENTER) */}
          <AnimatePresence>
            {phase === 'gate' && (
              <motion.div
                key="intro-gate"
                onClick={beginReel}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                transition={{ duration: 0.42, ease: [0.23, 1, 0.32, 1] }}
                className="absolute inset-0 z-20 flex cursor-pointer flex-col items-center justify-center gap-7 px-6 text-center"
              >
                {/* Crisp vector-effect non-scaling-stroke SVG pulse ring */}
                <span className="gate-ring relative block h-[72px] w-[72px]">
                  <svg
                    viewBox="0 0 100 100"
                    className="absolute inset-0 h-full w-full overflow-visible"
                    aria-hidden="true"
                  >
                    <circle
                      cx="50"
                      cy="50"
                      r="48"
                      fill="rgba(235, 94, 40, 0.08)"
                      stroke="rgba(244, 241, 234, 0.55)"
                      strokeWidth="1.5"
                      vectorEffect="non-scaling-stroke"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="48"
                      fill="none"
                      stroke="rgba(235, 94, 40, 0.78)"
                      strokeWidth="1.5"
                      vectorEffect="non-scaling-stroke"
                      className="gate-wave-circle"
                    />
                  </svg>
                  <span className="absolute top-1/2 left-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F4F1EA] shadow-[0_0_16px_#EB5E28]" />
                </span>

                <div className="space-y-2.5">
                  <p className="gate-label font-mono-data pl-[0.42em] text-xs font-medium tracking-[0.42em] text-[#EB5E28] uppercase sm:text-[13px]">
                    Click to Enter
                  </p>
                  <p className="font-mono-data text-[11px] tracking-[0.14em] text-[#A5A196] uppercase">
                    {SITE_META.handle} · Studio Reel &amp; Ambient Audio
                  </p>
                </div>

                {/* Unobtrusive direct skip for returning visitors */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    finishIntro();
                  }}
                  className="font-mono-data absolute bottom-7 cursor-pointer border-0 bg-transparent px-4 py-2 text-[11px] tracking-[0.22em] text-[#7C786E] uppercase transition-colors duration-200 hover:text-[#F4F1EA]"
                >
                  Skip Intro
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* STAGE 2: CINEMATIC TITLE REVEAL ON BIG CENTER STRIKE */}
          {phase === 'playing' && (
            <>
              <motion.div
                exit={{ scale: 1.24, opacity: 0 }}
                transition={{ duration: 0.78, ease: [0.77, 0, 0.175, 1] }}
                className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 px-5 text-center"
              >
                <div
                  className={`intro-title flex flex-wrap justify-center font-display text-[clamp(2.8rem,12.5vw,9.2rem)] leading-[0.98] font-bold tracking-[-0.04em] text-[#F4F1EA] ${
                    titleHit ? 'is-hit' : ''
                  }`}
                >
                  {TITLE_CHARS.map((ch, idx) => (
                    <span
                      key={`${ch}-${idx}`}
                      style={{ '--i': idx } as React.CSSProperties}
                      className={
                        ch === '.'
                          ? 'text-[#EB5E28]'
                          : ch === ' '
                            ? 'w-[0.28em]'
                            : undefined
                      }
                    >
                      {ch === ' ' ? '\u00A0' : ch}
                    </span>
                  ))}
                </div>

                <p
                  className={`font-mono-data pl-[0.42em] text-xs tracking-[0.42em] text-[#EB5E28] uppercase transition-opacity duration-700 ${
                    titleHit ? 'opacity-100 delay-300' : 'opacity-0'
                  }`}
                >
                  Welcome to the Studio
                </p>
              </motion.div>

              {/* Bottom hairline progress bar (4.1s GPU scaleX) */}
              <div className="pointer-events-none absolute right-0 bottom-0 left-0 z-20 h-[2px] bg-[rgba(244,241,234,0.1)]">
                <div
                  className="h-full origin-left bg-gradient-to-r from-transparent via-[#EB5E28] to-[#F4F1EA] transition-transform ease-linear"
                  style={{
                    transitionDuration: `${REEL_DURATION_MS}ms`,
                    transform: barRunning ? 'scaleX(1)' : 'scaleX(0)',
                  }}
                />
              </div>

              {/* Skip button during reel */}
              <button
                type="button"
                onClick={finishIntro}
                className="font-mono-data absolute bottom-7 left-1/2 z-20 -translate-x-1/2 cursor-pointer border-0 bg-transparent px-4 py-2 text-[11px] tracking-[0.24em] text-[#A5A196] uppercase transition-colors duration-200 hover:text-[#EB5E28]"
              >
                Skip
              </button>
            </>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
