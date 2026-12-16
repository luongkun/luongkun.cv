import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';
import { Volume2, VolumeX } from 'lucide-react';
import { SITE_META } from '../data/portfolio';
import { isSoundEnabled, playCinemaEnter, setSoundEnabled } from '../utils/sound';

interface CinematicIntroProps {
  visible: boolean;
  onEnter: () => void;
}

const REEL_FRAMES = [
  { src: '/images/project-kinetix.jpg', tag: 'SCENE 01 · WEBGPU ENGINE' },
  { src: '/images/project-vanguard.jpg', tag: 'SCENE 02 · EDGE TELEMETRY' },
  { src: '/images/project-monolith.jpg', tag: 'SCENE 03 · DESIGN SYSTEMS' },
  { src: '/images/project-aether.jpg', tag: 'SCENE 04 · SPATIAL AUDIO' },
  { src: '/images/hero-studio.jpg', tag: 'SCENE 05 · LUONGKUN STUDIO' },
];

const KINETIC_WORDS = ['SYSTEMS', 'CRAFT', 'MOTION', 'LUONG KUN'];

function formatTimecode(elapsedMs: number): string {
  const totalFrames = Math.floor((elapsedMs / 1000) * 24);
  const frames = totalFrames % 24;
  const totalSec = Math.floor(totalFrames / 24);
  const secs = totalSec % 60;
  const mins = Math.floor(totalSec / 60) % 60;
  return `00:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}:${String(frames).padStart(2, '0')}`;
}

/**
 * Video-like Dark Editorial Cinema Intro / Preloader.
 * Runs a 3-act film title sequence (quick-cut artwork reel -> kinetic title lockup -> ready state),
 * and clicking anywhere on screen (or pressing Enter / Space) lifts the cinema shutter into the site.
 */
export function CinematicIntro({ visible, onEnter }: CinematicIntroProps) {
  const reduced = useReducedMotion();

  const [progress, setProgress] = useState(0);
  const [frameIndex, setFrameIndex] = useState(0);
  const [wordIndex, setWordIndex] = useState(0);
  const [ready, setReady] = useState(false);
  const [timecode, setTimecode] = useState('00:00:00:00');
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [pointerActive, setPointerActive] = useState(false);

  const enteredRef = useRef(false);

  // Spring-tracked circular "ENTER" reticle following mouse cursor on pointer-fine screens
  const cursorX = useMotionValue(-120);
  const cursorY = useMotionValue(-120);
  const smoothX = useSpring(cursorX, { stiffness: 320, damping: 28, mass: 0.6 });
  const smoothY = useSpring(cursorY, { stiffness: 320, damping: 28, mass: 0.6 });

  const triggerEnter = () => {
    if (enteredRef.current) return;
    enteredRef.current = true;
    if (soundOn) {
      playCinemaEnter();
    }
    onEnter();
  };

  // Reset timeline whenever intro is shown (including Replay Intro)
  useEffect(() => {
    if (!visible) return;
    enteredRef.current = false;

    if (reduced) {
      setProgress(100);
      setFrameIndex(REEL_FRAMES.length - 1);
      setWordIndex(KINETIC_WORDS.length - 1);
      setReady(true);
      return;
    }

    setProgress(0);
    setFrameIndex(0);
    setWordIndex(0);
    setReady(false);

    const start = performance.now();
    const REEL_DURATION = 2750; // 2.75s crisp video-like title reel
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      setTimecode(formatTimecode(elapsed));

      const raw = Math.min(1, elapsed / REEL_DURATION);
      // Cubic ease-out progression so loading feels energetic & deliberate
      const eased = 1 - Math.pow(1 - raw, 2.4);
      const pct = Math.min(100, Math.round(eased * 100));
      setProgress(pct);

      // Act 1 -> Act 2 frame quick-cuts synced to progress
      if (raw < 0.88) {
        const nextFrame = Math.min(
          REEL_FRAMES.length - 1,
          Math.floor((raw / 0.88) * REEL_FRAMES.length)
        );
        setFrameIndex(nextFrame);
      } else {
        setFrameIndex(REEL_FRAMES.length - 1);
      }

      // Kinetic word sequence beats
      if (raw < 0.25) setWordIndex(0);
      else if (raw < 0.5) setWordIndex(1);
      else if (raw < 0.75) setWordIndex(2);
      else setWordIndex(3);

      if (raw >= 1) {
        setReady(true);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [visible, reduced]);

  // Lock body scroll & allow Enter / Space to enter cleanly
  useEffect(() => {
    if (!visible) return;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        triggerEnter();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [visible, soundOn]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== 'mouse') return;
    if (!pointerActive) setPointerActive(true);
    cursorX.set(e.clientX - 44);
    cursorY.set(e.clientY - 44);
  };

  const handleToggleSound = (e: React.MouseEvent) => {
    e.stopPropagation();
    const next = setSoundEnabled(!soundOn);
    setSoundOn(next);
  };

  const currentFrame = REEL_FRAMES[frameIndex] ?? REEL_FRAMES[REEL_FRAMES.length - 1];
  const currentWord = KINETIC_WORDS[wordIndex] ?? KINETIC_WORDS[KINETIC_WORDS.length - 1];

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Cinematic intro — click anywhere to enter luongkun.cv"
          onClick={triggerEnter}
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setPointerActive(false)}
          initial={{ opacity: 1 }}
          exit={
            reduced
              ? { opacity: 0 }
              : {
                  clipPath: 'inset(0 0 100% 0)',
                  transition: { duration: 0.72, ease: [0.77, 0, 0.175, 1] },
                }
          }
          style={{ clipPath: 'inset(0 0 0% 0)' }}
          className="no-print fixed inset-0 z-[80] flex cursor-pointer flex-col justify-between overflow-hidden bg-[#0B0B0A] text-[#F4F1EA] select-none"
        >
          {/* Ambient directional warm studio glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 68% 42%, rgba(235,94,40,0.16) 0%, rgba(235,94,40,0.03) 42%, rgba(11,11,10,0) 72%)',
            }}
          />

          {/* Top Cinema Letterbox Bar */}
          <div className="relative z-20 flex items-center justify-between border-b border-[rgba(244,241,234,0.11)] bg-[#0B0B0A]/90 px-5 py-4 sm:px-10">
            <div className="flex items-center gap-3">
              <span className="flex h-7 w-7 items-center justify-center rounded border border-[rgba(244,241,234,0.18)] bg-[#131311]">
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <path d="M3 2.5H5.5V11H12.5V13.5H3V2.5Z" fill="#F4F1EA" />
                  <circle cx="11.5" cy="4.5" r="2" fill="#EB5E28" />
                </svg>
              </span>
              <span className="font-mono-data text-xs tracking-[0.06em] text-[#F4F1EA] uppercase">
                {SITE_META.handle} · REEL 2026
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div className="hidden items-center gap-2 font-mono-data text-xs text-[#A5A196] sm:flex">
                <span
                  className={`h-2 w-2 rounded-full bg-[#EB5E28] ${ready ? '' : 'animate-pulse'}`}
                  aria-hidden="true"
                />
                <span>24FPS</span>
                <span className="text-[#F4F1EA]">{timecode}</span>
              </div>

              <button
                type="button"
                onClick={handleToggleSound}
                aria-pressed={soundOn}
                aria-label={soundOn ? 'Mute intro audio' : 'Enable intro audio'}
                className="pressable inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-[rgba(244,241,234,0.18)] bg-[#131311] px-3 text-[11px] font-medium text-[#F4F1EA] hover:border-[#EB5E28]"
              >
                {soundOn ? (
                  <Volume2 className="h-3.5 w-3.5 text-[#EB5E28]" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-[#A5A196]" />
                )}
                <span>{soundOn ? 'Audio On' : 'Audio Off'}</span>
              </button>
            </div>
          </div>

          {/* Center 16:9 Cinema Stage — Video-like Quick-Cut Reel + Title Sequence */}
          <div className="relative z-10 mx-auto flex w-full max-w-[1120px] flex-1 flex-col items-center justify-center px-5 py-6 sm:px-10">
            <div className="relative w-full overflow-hidden rounded-2xl border border-[rgba(244,241,234,0.14)] bg-[#121210] shadow-[0_32px_90px_rgba(0,0,0,0.8)]">
              <div className="relative aspect-[16/9] max-h-[58vh] w-full overflow-hidden">
                {/* Rapid-Cut Film Frames with smooth scale & clip-path transition */}
                <AnimatePresence mode="sync">
                  <motion.img
                    key={currentFrame.src}
                    src={currentFrame.src}
                    alt=""
                    initial={reduced ? { opacity: 0.4 } : { opacity: 0.35, scale: 1.09 }}
                    animate={
                      ready && !reduced
                        ? { opacity: 0.72, scale: 1.02 }
                        : { opacity: 0.65, scale: 1.0 }
                    }
                    exit={{ opacity: 0 }}
                    transition={{
                      duration: ready ? 2.4 : 0.48,
                      ease: [0.23, 1, 0.32, 1],
                    }}
                    className="absolute inset-0 h-full w-full object-cover object-center"
                  />
                </AnimatePresence>

                {/* Cinema Chiaroscuro Vignette */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0A]/90 via-[#0B0B0A]/35 to-[#0B0B0A]/60"
                />

                {/* Architectural Viewfinder Corner Marks */}
                <div aria-hidden="true" className="pointer-events-none absolute inset-4 sm:inset-6">
                  <span className="absolute top-0 left-0 h-4 w-4 border-t border-l border-[rgba(244,241,234,0.4)]" />
                  <span className="absolute top-0 right-0 h-4 w-4 border-t border-r border-[rgba(244,241,234,0.4)]" />
                  <span className="absolute bottom-0 left-0 h-4 w-4 border-b border-l border-[rgba(244,241,234,0.4)]" />
                  <span className="absolute right-0 bottom-0 h-4 w-4 border-r border-b border-[rgba(244,241,234,0.4)]" />
                </div>

                {/* Top-left scene label inside viewfinder */}
                <div className="absolute top-7 left-7 hidden items-center gap-2 font-mono-data text-[11px] tracking-[0.08em] text-[#D4D0C5] sm:flex sm:top-9 sm:left-9">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#EB5E28]" aria-hidden="true" />
                  <span>{currentFrame.tag}</span>
                </div>

                {/* Center Kinetic Film Title Sequence */}
                <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
                  <div className="overflow-hidden py-1">
                    <AnimatePresence mode="wait">
                      <motion.p
                        key={currentWord}
                        initial={reduced ? { opacity: 0 } : { y: '95%', opacity: 0 }}
                        animate={{ y: '0%', opacity: 1 }}
                        exit={reduced ? { opacity: 0 } : { y: '-95%', opacity: 0 }}
                        transition={{ duration: 0.34, ease: [0.23, 1, 0.32, 1] }}
                        className="font-display text-[clamp(2.4rem,8vw,6.2rem)] leading-[0.94] font-bold tracking-[-0.035em] text-[#F4F1EA]"
                      >
                        {currentWord}
                        {wordIndex === KINETIC_WORDS.length - 1 && (
                          <span className="text-[#EB5E28]">.</span>
                        )}
                      </motion.p>
                    </AnimatePresence>
                  </div>

                  <motion.p
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: ready ? 1 : 0.72, y: 0 }}
                    transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
                    className="mt-3 text-sm font-medium tracking-[0.02em] text-[#D4D0C5] sm:text-base"
                  >
                    {SITE_META.role} — {SITE_META.location}
                  </motion.p>

                  {/* Interactive Click-to-Enter Pill */}
                  <motion.div
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{
                      opacity: ready ? 1 : 0.65,
                      scale: ready ? 1 : 0.97,
                    }}
                    transition={{ duration: 0.36, ease: [0.23, 1, 0.32, 1] }}
                    className="mt-7"
                  >
                    <span
                      className={`pressable inline-flex min-h-[46px] items-center gap-3 rounded-full border px-6 text-xs font-semibold tracking-[0.08em] uppercase transition-colors duration-200 sm:text-sm ${
                        ready
                          ? 'border-[#EB5E28] bg-[#EB5E28] text-[#0B0B0A] shadow-[0_14px_38px_rgba(235,94,40,0.35)]'
                          : 'border-[rgba(244,241,234,0.22)] bg-[#0B0B0A]/75 text-[#F4F1EA]'
                      }`}
                    >
                      <span>{ready ? 'Click anywhere to enter' : 'Loading studio reel'}</span>
                      <span className="font-mono-data">{String(progress).padStart(3, '0')}%</span>
                    </span>
                  </motion.div>
                </div>
              </div>

              {/* Film Scrub Progress Bar (pure GPU scaleX) */}
              <div className="relative h-1 w-full bg-[#1C1C19]">
                <div
                  className="h-full origin-left bg-[#EB5E28] transition-transform duration-100 ease-out"
                  style={{ transform: `scaleX(${progress / 100})` }}
                />
              </div>
            </div>
          </div>

          {/* Bottom Cinema Letterbox Strip */}
          <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 border-t border-[rgba(244,241,234,0.11)] bg-[#0B0B0A]/90 px-5 py-4 text-xs text-[#A5A196] sm:px-10">
            <span className="font-mono-data">
              {ready ? 'READY · CLICK ANYWHERE OR PRESS ENTER' : 'BUFFERING COMPOSITOR & ASSETS...'}
            </span>
            <span className="font-mono-data text-[#F4F1EA]">
              {String(progress).padStart(3, '0')} / 100
            </span>
          </div>

          {/* Spring-Tracked Circular "ENTER" Cursor Reticle (desktop pointer-fine only) */}
          {!reduced && pointerActive && (
            <motion.div
              aria-hidden="true"
              style={{ x: smoothX, y: smoothY }}
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.7 }}
              transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
              className="pointer-events-none fixed top-0 left-0 z-30 hidden h-[88px] w-[88px] items-center justify-center rounded-full border border-[#EB5E28] bg-[#EB5E28]/16 text-[11px] font-semibold tracking-[0.12em] text-[#F4F1EA] uppercase backdrop-blur-xs lg:flex"
            >
              Enter
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
