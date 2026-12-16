import { useEffect, useRef } from 'react';

const INTERACTIVE_SELECTOR =
  'a, button, input, textarea, label, [role="button"], .spotlight-card';

/**
 * Zero-lag DPR-snapped Custom SVG Cursor (dot + non-scaling-stroke SVG ring).
 * Strictly active only on pointer-fine desktop devices with reduced-motion off.
 * Updates DOM transforms directly via getCoalescedEvents (zero React re-renders per frame).
 */
export function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reduced) return;

    const root = document.documentElement;
    const dot = dotRef.current;
    const ring = ringRef.current;
    if (!dot || !ring) return;

    const position = (el: HTMLDivElement, x: number, y: number) => {
      const dpr = window.devicePixelRatio || 1;
      const sx = Math.round(x * dpr) / dpr;
      const sy = Math.round(y * dpr) / dpr;
      el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%)`;
    };

    const handleMove = (ev: PointerEvent) => {
      if (ev.pointerType !== 'mouse') return;
      const list = typeof ev.getCoalescedEvents === 'function' ? ev.getCoalescedEvents() : null;
      const latest = list && list.length ? list[list.length - 1] : ev;

      position(dot, latest.clientX, latest.clientY);
      position(ring, latest.clientX, latest.clientY);

      if (!root.classList.contains('custom-cursor')) {
        root.classList.add('custom-cursor');
      }
      root.classList.add('cursor-visible');

      const target = ev.target as Element | null;
      root.classList.toggle('cursor-interactive', Boolean(target?.closest?.(INTERACTIVE_SELECTOR)));
    };

    const onDown = () => root.classList.add('cursor-pressed');
    const onUp = () => root.classList.remove('cursor-pressed');
    const onLeave = () => root.classList.remove('cursor-visible');
    const onEnter = () => {
      if (root.classList.contains('custom-cursor')) {
        root.classList.add('cursor-visible');
      }
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    document.addEventListener('pointerenter', onEnter);

    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('pointerenter', onEnter);
      root.classList.remove(
        'custom-cursor',
        'cursor-visible',
        'cursor-interactive',
        'cursor-pressed'
      );
    };
  }, []);

  return (
    <>
      <div ref={ringRef} id="studio-cursor-ring" className="no-print" aria-hidden="true">
        <svg viewBox="0 0 100 100" className="block h-full w-full overflow-visible">
          <circle
            cx="50"
            cy="50"
            r="48"
            fill="none"
            strokeWidth="1.5"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
      </div>
      <div ref={dotRef} id="studio-cursor-dot" className="no-print" aria-hidden="true" />
    </>
  );
}
