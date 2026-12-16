import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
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
 * Compact dark-editorial Floating Music Player Dock (bottom-right).
 * Shows active track, animated equalizer bars, quick prev/play/next controls,
 * mouse-wheel volume adjustment, and click-to-expand playlist drawer.
 */
export function FloatingMusicPlayer({ visible }: FloatingMusicPlayerProps) {
  const [snap, setSnap] = useState<MusicSnapshot>(() => musicEngine.getSnapshot());
  const [expanded, setExpanded] = useState(false);
  const dockRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => musicEngine.subscribe(setSnap), []);

  // Close expanded playlist when clicking outside
  useEffect(() => {
    if (!expanded) return;
    const onPointerDown = (e: PointerEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setExpanded(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [expanded]);

  const track = STUDIO_TRACKS[snap.trackIndex];
  const progressRatio = snap.durationSec > 0 ? snap.elapsedSec / snap.durationSec : 0;

  const handleWheel = (e: React.WheelEvent) => {
    if (!expanded) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.05 : -0.05;
    musicEngine.setVolume((snap.muted ? 0 : snap.volume) + delta);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          ref={dockRef}
          aria-label="Studio ambient music player"
          onWheel={handleWheel}
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.96 }}
          animate={reduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.96 }}
          transition={{ duration: 0.42, ease: [0.23, 1, 0.32, 1], delay: 0.18 }}
          className={`no-print fixed right-4 bottom-4 z-40 overflow-hidden rounded-2xl border bg-[#121210]/94 text-[#F4F1EA] shadow-[0_20px_50px_rgba(0,0,0,0.68)] backdrop-blur-md transition-[width,border-color] duration-300 sm:right-5 sm:bottom-5 ${
            expanded
              ? 'w-[min(340px,calc(100vw-24px))] border-[rgba(235,94,40,0.42)]'
              : 'w-[min(316px,calc(100vw-24px))] border-[rgba(244,241,234,0.14)] hover:border-[rgba(235,94,40,0.35)]'
          }`}
        >
          {/* Compact Top Row */}
          <div className="flex items-center gap-2.5 px-3 py-2.5">
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
              aria-label={expanded ? 'Collapse studio playlist' : 'Expand studio playlist'}
              className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
            >
              {/* Spinning studio disc + vermilion accent */}
              <span
                className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border bg-[#191916] ${
                  snap.playing
                    ? 'border-[#EB5E28]/60 text-[#EB5E28]'
                    : 'border-[rgba(244,241,234,0.14)] text-[#A5A196]'
                }`}
              >
                <Disc3
                  className={`h-4 w-4 ${snap.playing && !reduced ? 'animate-spin' : ''}`}
                  style={snap.playing && !reduced ? { animationDuration: '5.5s' } : undefined}
                  aria-hidden="true"
                />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-semibold text-[#F4F1EA]">
                  {track.title}
                </span>
                <span className="font-mono-data block truncate text-[10px] text-[#A5A196]">
                  {snap.playing ? 'NOW PLAYING' : 'PAUSED'} · {track.bpm} BPM
                </span>
              </span>

              {/* 4-Bar Animated Equalizer */}
              <span
                className={`eq-bars mr-1 flex h-3.5 items-end gap-[2px] ${
                  snap.playing ? 'is-playing' : ''
                }`}
                aria-hidden="true"
              >
                <i />
                <i />
                <i />
                <i />
              </span>
            </button>

            {/* Quick Transport Controls */}
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => musicEngine.prev()}
                className={`pressable h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#A5A196] hover:bg-[#1E1E1A] hover:text-[#F4F1EA] ${
                  expanded ? 'inline-flex' : 'hidden sm:inline-flex'
                }`}
                aria-label="Previous track"
              >
                <SkipBack className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => musicEngine.toggle()}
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
                onClick={() => musicEngine.next()}
                className="pressable inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-[#A5A196] hover:bg-[#1E1E1A] hover:text-[#F4F1EA]"
                aria-label="Next track"
              >
                <SkipForward className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                className="pressable inline-flex h-8 w-7 cursor-pointer items-center justify-center rounded-full text-[#A5A196] hover:text-[#F4F1EA]"
                aria-label="Toggle playlist drawer"
              >
                <ChevronUp
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    expanded ? 'rotate-180 text-[#EB5E28]' : ''
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Compact Progress Hairline (GPU scaleX) */}
          {!expanded && (
            <div className="h-[2px] w-full bg-[rgba(244,241,234,0.08)]">
              <div
                className="h-full origin-left bg-[#EB5E28] transition-transform duration-200 linear"
                style={{ transform: `scaleX(${progressRatio})` }}
              />
            </div>
          )}

          {/* Expandable Playlist + Volume Drawer */}
          <AnimatePresence initial={false}>
            {expanded && (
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
