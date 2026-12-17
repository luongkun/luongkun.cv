import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronUp,
  Disc3,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { musicEngine, STUDIO_TRACKS, type MusicSnapshot } from '../utils/musicEngine';

interface FloatingMusicPlayerProps {
  visible: boolean;
}

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/**
 * Auto-collapsing Dynamic Pill Studio Music Dock (bottom-right):
 * - Idle: smoothly shrinks into a compact 86px capsule (spinning disc + live 4-bar equalizer).
 * - Hover (mouse) or Click/Tap (desktop & touch): glides open leftward into full transport controls.
 * - Click title/chevron while open: opens full playlist, seek bar, and volume drawer.
 * - Pointer leave (after 380ms grace delay) or click outside: glides smoothly back to compact capsule.
 */
export function FloatingMusicPlayer({ visible }: FloatingMusicPlayerProps) {
  const [snap, setSnap] = useState<MusicSnapshot>(() => musicEngine.getSnapshot());
  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [playlistOpen, setPlaylistOpen] = useState(false);
  const dockRef = useRef<HTMLElement>(null);
  const collapseTimerRef = useRef<number>(0);

  const isExpanded = hovered || pinned || playlistOpen;

  useEffect(() => musicEngine.subscribe(setSnap), []);

  useEffect(() => {
    return () => {
      if (collapseTimerRef.current) {
        window.clearTimeout(collapseTimerRef.current);
      }
    };
  }, []);

  // Collapse pinned bar & playlist drawer cleanly when clicking/tapping outside the dock
  useEffect(() => {
    if (!pinned && !playlistOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setPlaylistOpen(false);
        setPinned(false);
        setHovered(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [pinned, playlistOpen]);

  const handlePointerEnter = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    if (collapseTimerRef.current) {
      window.clearTimeout(collapseTimerRef.current);
      collapseTimerRef.current = 0;
    }
    setHovered(true);
  };

  const handlePointerLeave = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    if (collapseTimerRef.current) {
      window.clearTimeout(collapseTimerRef.current);
    }
    collapseTimerRef.current = window.setTimeout(() => {
      setHovered(false);
      if (!playlistOpen) {
        setPinned(false);
      }
    }, 380);
  };

  const track = STUDIO_TRACKS[snap.trackIndex];
  const progressRatio = snap.durationSec > 0 ? snap.elapsedSec / snap.durationSec : 0;

  const handleWheel = (e: React.WheelEvent) => {
    if (!playlistOpen) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.05 : -0.05;
    musicEngine.setVolume((snap.muted ? 0 : snap.volume) + delta);
  };

  const containerStateClass = playlistOpen
    ? 'w-[min(344px,calc(100vw-24px))] rounded-2xl border-[rgba(235,94,40,0.46)]'
    : isExpanded
      ? 'w-[min(324px,calc(100vw-24px))] rounded-2xl border-[rgba(235,94,40,0.36)]'
      : 'w-[54px] rounded-[27px] border-[rgba(244,241,234,0.2)] hover:border-[rgba(235,94,40,0.45)]';

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          ref={dockRef}
          aria-label="Studio ambient music player"
          onPointerEnter={handlePointerEnter}
          onPointerLeave={handlePointerLeave}
          onWheel={handleWheel}
          initial={{ opacity: 0, y: 24, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 18, scale: 0.94 }}
          transition={{ duration: 0.38, ease: [0.23, 1, 0.32, 1], delay: 0.14 }}
          style={{
            transitionProperty: 'width, border-radius, border-color, box-shadow',
            transitionDuration: '300ms',
            transitionTimingFunction: 'cubic-bezier(0.23, 1, 0.32, 1)',
          }}
          className={`no-print fixed right-4 bottom-4 z-40 overflow-hidden border bg-[#121210]/96 text-[#F4F1EA] shadow-[0_18px_46px_rgba(0,0,0,0.74)] sm:right-5 sm:bottom-5 ${containerStateClass}`}
        >
          {/* Unified Dynamic Pill Top Row — pure 54x54 circular disc orb when collapsed */}
          <div className="flex h-[52px] items-center px-[8px]">
            {/* Primary Interactive Pill Trigger (expands on tap when collapsed; toggles playlist when open) */}
            <button
              type="button"
              onClick={() => {
                if (!isExpanded) {
                  setPinned(true);
                } else {
                  setPinned(true);
                  setPlaylistOpen((v) => !v);
                }
              }}
              aria-expanded={isExpanded}
              aria-label={
                !isExpanded
                  ? `Expand music player — ${track.title}`
                  : playlistOpen
                    ? 'Collapse studio playlist'
                    : 'Expand studio playlist'
              }
              className={`flex min-w-0 flex-1 cursor-pointer items-center text-left transition-[gap] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                isExpanded ? 'gap-2.5' : 'gap-0'
              }`}
            >
              {/* Always-visible Spinning Studio Disc */}
              <span
                className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border bg-[#191916] transition-colors duration-200 ${
                  snap.playing
                    ? 'border-[#EB5E28]/70 text-[#EB5E28]'
                    : 'border-[rgba(244,241,234,0.16)] text-[#A5A196]'
                }`}
              >
                <Disc3
                  className={`h-4 w-4 ${snap.playing ? 'animate-spin' : ''}`}
                  style={snap.playing ? { animationDuration: '5.5s' } : undefined}
                  aria-hidden="true"
                />
              </span>

              {/* Track Title + BPM (smoothly unfolds when expanded) */}
              <span
                className={`min-w-0 overflow-hidden whitespace-nowrap transition-[max-width,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                  isExpanded ? 'max-w-[140px] flex-1 opacity-100' : 'max-w-0 opacity-0'
                }`}
              >
                <span className="block truncate text-xs font-semibold text-[#F4F1EA]">
                  {track.title}
                </span>
                <span className="font-mono-data block truncate text-[10px] text-[#A5A196]">
                  {snap.playing ? 'NOW PLAYING' : 'PAUSED'} · {track.bpm} BPM
                </span>
              </span>

              {/* 4-Bar Animated Equalizer (hidden completely while collapsed into circular orb) */}
              <span
                className={`eq-bars flex h-3.5 shrink-0 items-end gap-[2.5px] overflow-hidden transition-[max-width,opacity,margin] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                  snap.playing ? 'is-playing' : ''
                } ${isExpanded ? 'mr-1 max-w-[20px] opacity-100' : 'pointer-events-none mr-0 max-w-0 opacity-0'}`}
                aria-hidden="true"
              >
                <i />
                <i />
                <i />
                <i />
              </span>
            </button>

            {/* Quick Transport Controls (smoothly reveal when expanded) */}
            <div
              aria-hidden={!isExpanded}
              className={`flex shrink-0 items-center gap-1 overflow-hidden transition-[max-width,opacity,margin] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                isExpanded
                  ? 'ml-1 max-w-[148px] opacity-100'
                  : 'pointer-events-none ml-0 max-w-0 opacity-0'
              }`}
            >
              <button
                type="button"
                tabIndex={isExpanded ? 0 : -1}
                onClick={() => {
                  setPinned(true);
                  musicEngine.prev();
                }}
                className={`pressable h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#A5A196] hover:bg-[#1E1E1A] hover:text-[#F4F1EA] ${
                  playlistOpen ? 'inline-flex' : 'hidden sm:inline-flex'
                }`}
                aria-label="Previous track"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                tabIndex={isExpanded ? 0 : -1}
                onClick={() => {
                  setPinned(true);
                  musicEngine.toggle();
                }}
                className="pressable inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#EB5E28] text-[#0B0B0A] hover:bg-[#F47442]"
                aria-label={snap.playing ? 'Pause ambient music' : 'Play ambient music'}
              >
                {snap.playing ? (
                  <Pause className="h-3.5 w-3.5 fill-current" />
                ) : (
                  <Play className="h-3.5 w-3.5 translate-x-[0.5px] fill-current" />
                )}
              </button>

              <button
                type="button"
                tabIndex={isExpanded ? 0 : -1}
                onClick={() => {
                  setPinned(true);
                  musicEngine.next();
                }}
                className="pressable inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#A5A196] hover:bg-[#1E1E1A] hover:text-[#F4F1EA]"
                aria-label="Next track"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                tabIndex={isExpanded ? 0 : -1}
                onClick={() => {
                  setPinned(true);
                  setPlaylistOpen((v) => !v);
                }}
                className="pressable inline-flex h-8 w-7 cursor-pointer items-center justify-center rounded-full text-[#A5A196] hover:text-[#F4F1EA]"
                aria-label="Toggle playlist drawer"
              >
                <ChevronUp
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    playlistOpen ? 'rotate-180 text-[#EB5E28]' : ''
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Compact Progress Hairline (visible while expanded bar is open without playlist) */}
          {isExpanded && !playlistOpen && (
            <div className="h-[2px] w-full bg-[rgba(244,241,234,0.08)]">
              <div
                className="h-full origin-left bg-[#EB5E28] transition-transform duration-200 linear"
                style={{ transform: `scaleX(${progressRatio})` }}
              />
            </div>
          )}

          {/* Expandable Playlist + Volume Drawer */}
          <AnimatePresence initial={false}>
            {playlistOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
                className="overflow-hidden border-t border-[rgba(244,241,234,0.1)]"
              >
                <div className="space-y-3.5 p-3.5">
                  {/* Seek Bar */}
                  <div className="flex items-center gap-2.5 font-mono-data text-[10px] text-[#A5A196]">
                    <span className="w-8">{fmtTime(snap.elapsedSec)}</span>
                    <input
                      type="range"
                      min={0}
                      max={snap.durationSec}
                      step={1}
                      value={Math.floor(snap.elapsedSec)}
                      onChange={(e) => musicEngine.seek(Number(e.target.value))}
                      aria-label="Seek track position"
                      className="h-1 flex-1 cursor-pointer appearance-none rounded-full bg-[#242420] accent-[#EB5E28]"
                    />
                    <span className="w-8 text-right">{fmtTime(snap.durationSec)}</span>
                  </div>

                  {/* Volume Control */}
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => musicEngine.toggleMute()}
                      className="pressable inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#A5A196] hover:bg-[#1E1E1A] hover:text-[#F4F1EA]"
                      aria-label={snap.muted ? 'Unmute music' : 'Mute music'}
                    >
                      {snap.muted || snap.volume === 0 ? (
                        <VolumeX className="h-3.5 w-3.5 text-[#EB5E28]" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.02}
                      value={snap.muted ? 0 : snap.volume}
                      onChange={(e) => musicEngine.setVolume(Number(e.target.value))}
                      aria-label="Music volume"
                      className="h-1 flex-1 cursor-pointer appearance-none rounded-full bg-[#242420] accent-[#EB5E28]"
                    />
                    <span className="font-mono-data w-8 text-right text-[10px] text-[#A5A196]">
                      {Math.round((snap.muted ? 0 : snap.volume) * 100)}%
                    </span>
                  </div>

                  {/* Studio Rotation Playlist */}
                  <div className="space-y-1 border-t border-[rgba(244,241,234,0.1)] pt-2.5">
                    <p className="font-mono-data px-1.5 text-[10px] tracking-[0.12em] text-[#7C786E] uppercase">
                      Studio Rotation
                    </p>
                    {STUDIO_TRACKS.map((item, idx) => {
                      const active = idx === snap.trackIndex;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => musicEngine.selectTrack(idx, true)}
                          className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-2 text-left transition-colors duration-150 ${
                            active
                              ? 'bg-[#EB5E28]/14 text-[#F4F1EA]'
                              : 'text-[#A5A196] hover:bg-[#1B1B18] hover:text-[#F4F1EA]'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2.5">
                            <span className="font-mono-data text-[10px] text-[#EB5E28]">
                              0{idx + 1}
                            </span>
                            <span className="truncate text-xs font-medium">{item.title}</span>
                          </span>
                          <span className="font-mono-data shrink-0 text-[10px] text-[#7C786E]">
                            {fmtTime(item.durationSec)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
