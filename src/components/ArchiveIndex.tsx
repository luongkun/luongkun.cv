import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { ARCHIVE_ITEMS, type ArchiveItem } from '../data/portfolio';
import { playClick } from '../utils/sound';

const CATEGORIES = ['All', 'Systems', 'Creative UI', 'Open Source'] as const;
type CategoryFilter = (typeof CATEGORIES)[number];

export function ArchiveIndex() {
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('All');
  const [hoveredItem, setHoveredItem] = useState<ArchiveItem | null>(null);
  const [clipInset, setClipInset] = useState('inset(0 75% 0 0 round 999px)');

  const tabContainerRef = useRef<HTMLDivElement>(null);
  const tabButtonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const listSectionRef = useRef<HTMLDivElement>(null);

  const reduced = useReducedMotion();

  // Spring-tracked floating visual preview (updated strictly via MotionValues — zero React re-renders per frame)
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const previewX = useSpring(pointerX, { stiffness: 260, damping: 28, mass: 0.7 });
  const previewY = useSpring(pointerY, { stiffness: 260, damping: 28, mass: 0.7 });

  const filteredItems =
    activeCategory === 'All'
      ? ARCHIVE_ITEMS
      : ARCHIVE_ITEMS.filter((item) => item.category === activeCategory);

  // Measure active tab bounds to drive Emil Kowalski's synchronized clip-path active layer
  const updateClip = () => {
    const container = tabContainerRef.current;
    const activeIdx = CATEGORIES.indexOf(activeCategory);
    const activeBtn = tabButtonRefs.current[activeIdx];
    if (!container || !activeBtn) return;

    const containerRect = container.getBoundingClientRect();
    const btnRect = activeBtn.getBoundingClientRect();
    if (containerRect.width <= 0) return;

    const leftPct = ((btnRect.left - containerRect.left) / containerRect.width) * 100;
    const rightPct = ((containerRect.right - btnRect.right) / containerRect.width) * 100;
    setClipInset(`inset(0 ${Math.max(0, rightPct).toFixed(2)}% 0 ${Math.max(0, leftPct).toFixed(2)}% round 999px)`);
  };

  useLayoutEffect(() => {
    updateClip();
  }, [activeCategory]);

  useEffect(() => {
    window.addEventListener('resize', updateClip, { passive: true });
    return () => window.removeEventListener('resize', updateClip);
  }, [activeCategory]);

  const handleListPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== 'mouse') return;
    const container = listSectionRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const relY = e.clientY - rect.top;
    // Clamp preview cleanly within right side of container
    pointerX.set(Math.min(rect.width - 280, Math.max(24, relX + 28)));
    pointerY.set(relY - 90);
  };

  return (
    <section
      id="archive"
      className="border-b border-[rgba(244,241,234,0.11)] py-24 sm:py-28"
      aria-labelledby="archive-heading"
    >
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
        {/* Header + Synchronized Clip-Path Category Filter Tabs */}
        <div className="mb-12 flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div className="space-y-3">
            <h2
              id="archive-heading"
              className="font-display text-[clamp(2rem,4.5vw,3.5rem)] leading-[1] font-bold tracking-[-0.03em] text-[#F4F1EA]"
            >
              Open Source &amp; Experiments
            </h2>
            <p className="max-w-[48ch] text-base text-[#A5A196]">
              Libraries, developer tools, and shader primitives shipped in the open.
            </p>
          </div>

          {/* Duplicated Clip-Path Tab Bar (perfectly synced text & pill color swap) */}
          <div className="max-w-full overflow-x-auto self-start md:self-auto">
            <div
              ref={tabContainerRef}
              role="tablist"
              aria-label="Filter archive by category"
              className="depth-surface relative inline-flex shrink-0 rounded-full border border-[rgba(244,241,234,0.15)] p-1"
            >
              {/* Base layer */}
              {CATEGORIES.map((category, index) => (
                <button
                  key={category}
                  ref={(el) => {
                    tabButtonRefs.current[index] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={activeCategory === category}
                  onClick={() => {
                    playClick();
                    setActiveCategory(category);
                  }}
                  className="pressable relative z-10 min-h-[38px] shrink-0 cursor-pointer whitespace-nowrap rounded-full px-3.5 text-xs font-medium text-[#A5A196] hover:text-[#F4F1EA] sm:px-5 sm:text-sm"
                >
                  {category}
                </button>
              ))}

              {/* Clipped Active Layer */}
              <div
                aria-hidden="true"
                className="clip-tab-overlay pointer-events-none absolute inset-1 z-20 flex rounded-full bg-[#EB5E28]"
                style={{ clipPath: clipInset }}
              >
                {CATEGORIES.map((category) => (
                  <span
                    key={`active-${category}`}
                    className="inline-flex min-h-[38px] shrink-0 items-center justify-center whitespace-nowrap rounded-full px-3.5 text-xs font-semibold text-[#0B0B0A] sm:px-5 sm:text-sm"
                  >
                    {category}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Ledger + Floating Spring Preview */}
        <div
          ref={listSectionRef}
          onPointerMove={handleListPointerMove}
          onPointerLeave={() => setHoveredItem(null)}
          className="relative border-t border-[rgba(244,241,234,0.11)]"
        >
          {/* Floating preview card (pointer-fine desktop only) */}
          <AnimatePresence>
            {hoveredItem && !reduced && (
              <motion.div
                key="archive-floating-preview"
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
                style={{ x: previewX, y: previewY }}
                className="pointer-events-none absolute top-0 left-0 z-30 hidden w-[264px] overflow-hidden rounded-xl border border-[rgba(244,241,234,0.2)] bg-[#151512] shadow-[0_24px_48px_rgba(0,0,0,0.65)] lg:block"
                aria-hidden="true"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#1D1D1A]">
                  <img
                    src={hoveredItem.previewImage}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex items-center justify-between px-3.5 py-2.5 text-xs">
                  <span className="font-mono-data text-[#F4F1EA]">{hoveredItem.name}</span>
                  <span className="font-mono-data text-[#EB5E28]">{hoveredItem.metric}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <ul className="divide-y divide-[rgba(244,241,234,0.11)]">
            <AnimatePresence mode="popLayout" initial={false}>
              {filteredItems.map((item) => (
                <motion.li
                  key={item.id}
                  layout
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse') setHoveredItem(item);
                  }}
                >
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group grid grid-cols-1 items-center gap-3 rounded-xl px-2 py-5 transition-colors duration-200 hover:bg-[#161613]/72 hover:backdrop-blur-sm sm:grid-cols-12 sm:gap-6 sm:px-4"
                  >
                    <div className="flex items-center justify-between sm:col-span-3">
                      <span className="font-display text-lg font-semibold tracking-[-0.015em] text-[#F4F1EA] transition-colors duration-150 group-hover:text-[#F47442] sm:text-xl">
                        {item.name}
                      </span>
                      <span className="font-mono-data shrink-0 whitespace-nowrap text-xs text-[#EB5E28] sm:hidden">
                        {item.metric}
                      </span>
                    </div>

                    <p className="text-sm leading-relaxed text-[#A5A196] sm:col-span-5">
                      {item.summary}
                    </p>

                    <div className="flex items-center justify-between gap-4 sm:col-span-4 sm:justify-end">
                      <span className="font-mono-data text-xs text-[#A5A196]">{item.stack}</span>
                      <span className="font-mono-data hidden shrink-0 whitespace-nowrap text-xs font-medium text-[#F4F1EA] sm:inline">
                        {item.metric}
                      </span>
                      <ArrowUpRight
                        className="h-4 w-4 shrink-0 text-[#A5A196] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#EB5E28]"
                        aria-hidden="true"
                      />
                    </div>
                  </a>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
      </div>
    </section>
  );
}
