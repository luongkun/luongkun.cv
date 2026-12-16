import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Play, Plus, RotateCcw, Sliders } from 'lucide-react';
import { CAPABILITIES, MOTION_PRESETS, type MotionPreset } from '../data/portfolio';
import { playClick, playThock } from '../utils/sound';

/**
 * Generates an accurate SVG path of a 1D damped harmonic oscillator step response (0 -> 1)
 * for the given stiffness (k), damping (c), and mass (m).
 */
function buildSpringCurvePath(stiffness: number, damping: number, mass: number): string {
  const width = 280;
  const height = 84;
  const baselineY = 66;
  const targetY = 24;
  const duration = 1.15;
  const steps = 90;
  const dt = duration / steps;

  let x = 0;
  let v = 0;
  const points: string[] = [];

  for (let i = 0; i <= steps; i++) {
    const px = (i / steps) * width;
    const py = baselineY - x * (baselineY - targetY);
    const clampedY = Math.max(6, Math.min(height - 4, py));
    points.push(`${i === 0 ? 'M' : 'L'}${px.toFixed(1)},${clampedY.toFixed(1)}`);

    // Semi-implicit Euler integration (sub-stepped for numerical stability)
    const subSteps = 4;
    const subDt = dt / subSteps;
    for (let s = 0; s < subSteps; s++) {
      const a = (-stiffness * (x - 1) - damping * v) / mass;
      v += a * subDt;
      x += v * subDt;
    }
  }

  return points.join(' ');
}

export function CraftLab() {
  const [openCapability, setOpenCapability] = useState<string>(CAPABILITIES[0].id);
  const [activePreset, setActivePreset] = useState<MotionPreset>(MOTION_PRESETS[0]);
  const [stiffness, setStiffness] = useState(MOTION_PRESETS[0].stiffness);
  const [damping, setDamping] = useState(MOTION_PRESETS[0].damping);
  const [mass, setMass] = useState(MOTION_PRESETS[0].mass);
  const [impulseRight, setImpulseRight] = useState(false);
  const [maxTravel, setMaxTravel] = useState(180);
  const trackRef = useRef<HTMLDivElement>(null);

  const reduced = useReducedMotion();

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const measure = () => {
      // Inner track width minus horizontal padding (40px) and puck width (112px)
      const travel = Math.max(0, Math.floor(el.clientWidth - 152));
      setMaxTravel(travel);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const curvePath = useMemo(
    () => buildSpringCurvePath(stiffness, damping, mass),
    [stiffness, damping, mass]
  );

  const selectPreset = (preset: MotionPreset) => {
    playClick();
    setActivePreset(preset);
    setStiffness(preset.stiffness);
    setDamping(preset.damping);
    setMass(preset.mass);
    setImpulseRight((prev) => !prev);
  };

  const resetDefaults = () => {
    selectPreset(MOTION_PRESETS[0]);
  };

  const dampingRatio = (damping / (2 * Math.sqrt(stiffness * mass))).toFixed(2);

  return (
    <section
      id="craft"
      className="border-b border-[rgba(244,241,234,0.11)] py-24 sm:py-32"
      aria-labelledby="craft-heading"
    >
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
        <div className="mb-14 flex flex-col justify-between gap-6 border-b border-[rgba(244,241,234,0.11)] pb-8 md:flex-row md:items-end">
          <h2
            id="craft-heading"
            className="font-display text-[clamp(2.25rem,5vw,4rem)] leading-[0.98] font-bold tracking-[-0.03em] text-[#F4F1EA]"
          >
            Capabilities &amp; Craft Lab
          </h2>
          <p className="max-w-[44ch] text-base leading-relaxed text-[#A5A196]">
            How I structure production architectures — paired with a live spring workbench you can
            drag and tune directly on this page.
          </p>
        </div>

        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left 6 cols: Interactive Capabilities Accordion Ledger */}
          <div className="divide-y divide-[rgba(244,241,234,0.11)] border-y border-[rgba(244,241,234,0.11)] lg:col-span-6">
            {CAPABILITIES.map((cap) => {
              const isOpen = openCapability === cap.id;
              return (
                <div key={cap.id}>
                  <button
                    type="button"
                    onClick={() => {
                      playThock();
                      setOpenCapability(isOpen ? '' : cap.id);
                    }}
                    aria-expanded={isOpen}
                    aria-controls={`capability-panel-${cap.id}`}
                    className="group flex w-full cursor-pointer items-center justify-between gap-4 py-6 text-left"
                  >
                    <div className="space-y-1">
                      <h3 className="font-display text-xl font-semibold tracking-[-0.02em] text-[#F4F1EA] transition-colors duration-150 group-hover:text-[#F47442] sm:text-2xl">
                        {cap.title}
                      </h3>
                      <p className="text-sm text-[#A5A196]">{cap.tagline}</p>
                    </div>
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[rgba(244,241,234,0.16)] text-[#F4F1EA] transition-[transform,border-color,background-color] duration-200 ${
                        isOpen
                          ? 'rotate-45 border-[#EB5E28] bg-[#EB5E28] text-[#0B0B0A]'
                          : 'bg-[#131311]/75 backdrop-blur-sm group-hover:border-[rgba(244,241,234,0.34)]'
                      }`}
                      aria-hidden="true"
                    >
                      <Plus className="h-4 w-4" />
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`capability-panel-${cap.id}`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-5 pb-7">
                          <p className="max-w-[58ch] text-sm leading-[1.68] text-[#D4D0C5]">
                            {cap.description}
                          </p>
                          <ul className="space-y-2">
                            {cap.deliverables.map((item) => (
                              <li
                                key={item}
                                className="flex items-start gap-2.5 text-sm text-[#A5A196]"
                              >
                                <span
                                  className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#EB5E28]"
                                  aria-hidden="true"
                                />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                          <div className="flex flex-wrap gap-2 pt-1">
                            {cap.tools.map((tool) => (
                              <span
                                key={tool}
                                className="font-mono-data rounded-full border border-[rgba(244,241,234,0.13)] bg-[#131311]/75 px-3 py-1 text-xs text-[#F4F1EA] backdrop-blur-sm"
                              >
                                {tool}
                              </span>
                            ))}
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>

          {/* Right 6 cols: Live Interactive Spring Physics Workbench */}
          <div className="depth-surface-card rounded-2xl border border-[rgba(244,241,234,0.15)] p-6 sm:p-7 lg:col-span-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[rgba(244,241,234,0.11)] pb-5">
              <div className="flex items-center gap-2.5">
                <Sliders className="h-4 w-4 text-[#EB5E28]" aria-hidden="true" />
                <h3 className="font-display text-lg font-semibold text-[#F4F1EA]">
                  Interactive Spring Physics Lab
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playThock();
                    setImpulseRight((prev) => !prev);
                  }}
                  className="pressable inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#EB5E28] px-4 text-xs font-semibold text-[#0B0B0A] hover:bg-[#F47442]"
                >
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>Trigger Impulse</span>
                </button>
                <button
                  type="button"
                  onClick={resetDefaults}
                  className="pressable inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[rgba(244,241,234,0.16)] bg-[#0B0B0A] text-[#A5A196] hover:text-[#F4F1EA]"
                  aria-label="Reset spring parameters"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Preset Switcher Pills */}
            <div className="mt-5 flex flex-wrap gap-2">
              {MOTION_PRESETS.map((preset) => {
                const selected =
                  activePreset.id === preset.id &&
                  stiffness === preset.stiffness &&
                  damping === preset.damping &&
                  mass === preset.mass;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => selectPreset(preset)}
                    className={`pressable min-h-[36px] cursor-pointer rounded-full border px-3.5 text-xs font-medium ${
                      selected
                        ? 'border-[#EB5E28] bg-[#EB5E28]/14 text-[#F4F1EA]'
                        : 'border-[rgba(244,241,234,0.12)] bg-[#0B0B0A] text-[#A5A196] hover:border-[rgba(244,241,234,0.28)] hover:text-[#F4F1EA]'
                    }`}
                  >
                    {preset.name}
                  </button>
                );
              })}
            </div>

            {/* Interactive Track & Draggable Spring Puck */}
            <div className="mt-5 rounded-xl border border-[rgba(244,241,234,0.11)] bg-[#0B0B0A]/75 p-5 backdrop-blur-sm">
              <div className="mb-3 flex items-center justify-between gap-3 text-xs text-[#A5A196]">
                <span>Drag the puck or press Trigger Impulse</span>
                <span className="font-mono-data shrink-0 whitespace-nowrap text-[#F4F1EA]">
                  ζ = {dampingRatio}
                </span>
              </div>

              <div
                ref={trackRef}
                className="relative flex h-24 items-center overflow-hidden rounded-lg border border-[rgba(244,241,234,0.08)] bg-[#11110F] px-5"
              >
                {/* Calibrated track line */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute right-8 left-8 h-px bg-[rgba(244,241,234,0.16)]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-8 h-2.5 w-2.5 rounded-full border border-[rgba(244,241,234,0.3)] bg-[#0B0B0A]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute right-8 h-2.5 w-2.5 rounded-full border border-[#EB5E28]/60 bg-[#0B0B0A]"
                />

                <motion.div
                  drag={reduced ? false : 'x'}
                  dragConstraints={{ left: 0, right: maxTravel }}
                  dragElastic={0.22}
                  dragSnapToOrigin
                  animate={{
                    x: impulseRight ? maxTravel : 0,
                  }}
                  transition={
                    reduced
                      ? { duration: 0.15 }
                      : {
                          type: 'spring',
                          stiffness,
                          damping,
                          mass,
                        }
                  }
                  whileTap={{ scale: 0.96 }}
                  onClick={() => {
                    playThock();
                    setImpulseRight((prev) => !prev);
                  }}
                  className="relative z-10 flex h-12 w-28 cursor-grab items-center justify-center rounded-full border border-[#F47442]/60 bg-[#EB5E28] text-xs font-semibold text-[#0B0B0A] shadow-[0_8px_24px_rgba(235,94,40,0.3)] select-none active:cursor-grabbing"
                >
                  Drag / Tap
                </motion.div>
              </div>

              {/* Live Mathematical Step Response Curve */}
              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <svg
                  viewBox="0 0 280 84"
                  className="h-20 w-full max-w-[300px] overflow-visible"
                  role="img"
                  aria-label={`Spring step response curve with stiffness ${stiffness}, damping ${damping}, mass ${mass}`}
                >
                  {/* Target settle line */}
                  <line
                    x1="0"
                    y1="24"
                    x2="280"
                    y2="24"
                    stroke="rgba(244,241,234,0.18)"
                    strokeDasharray="3 4"
                    strokeWidth="1"
                  />
                  {/* Baseline */}
                  <line
                    x1="0"
                    y1="66"
                    x2="280"
                    y2="66"
                    stroke="rgba(244,241,234,0.1)"
                    strokeWidth="1"
                  />
                  <path
                    d={curvePath}
                    fill="none"
                    stroke="#EB5E28"
                    strokeWidth="2.25"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>

                <p className="max-w-[26ch] text-xs leading-relaxed text-[#A5A196]">
                  {activePreset.feel}
                </p>
              </div>
            </div>

            {/* Real-time Sliders */}
            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
              <label className="block space-y-2">
                <span className="flex items-center justify-between text-xs text-[#A5A196]">
                  <span>Stiffness</span>
                  <span className="font-mono-data text-[#F4F1EA]">{stiffness}</span>
                </span>
                <input
                  type="range"
                  min={100}
                  max={600}
                  step={10}
                  value={stiffness}
                  onChange={(e) => setStiffness(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#242420] accent-[#EB5E28]"
                />
              </label>

              <label className="block space-y-2">
                <span className="flex items-center justify-between text-xs text-[#A5A196]">
                  <span>Damping</span>
                  <span className="font-mono-data text-[#F4F1EA]">{damping}</span>
                </span>
                <input
                  type="range"
                  min={10}
                  max={50}
                  step={1}
                  value={damping}
                  onChange={(e) => setDamping(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#242420] accent-[#EB5E28]"
                />
              </label>

              <label className="block space-y-2">
                <span className="flex items-center justify-between text-xs text-[#A5A196]">
                  <span>Mass</span>
                  <span className="font-mono-data text-[#F4F1EA]">{mass.toFixed(2)}</span>
                </span>
                <input
                  type="range"
                  min={0.5}
                  max={2.0}
                  step={0.05}
                  value={mass}
                  onChange={(e) => setMass(Number(e.target.value))}
                  className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-[#242420] accent-[#EB5E28]"
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
