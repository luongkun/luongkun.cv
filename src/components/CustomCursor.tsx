import { useEffect, useRef } from 'react';

const INTERACTIVE_SELECTOR =
  'a, button, input, textarea, label, [role="button"], .spotlight-card';

/**
 * Zero-lag DPR-snapped Custom SVG Cursor (dot + non-scaling-stroke SVG ring).
 * Strictly active only on pointer-fine desktop devices with reduced-motion off.
 * Toggles visual state classes directly on the cursor nodes (never on <html>)
 * to guarantee zero full-document style recalculations while moving the mouse.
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

    let customEnabled = false;
    let isVisible = false;
    let isInteractive = false;
    let isPressed = false;
    let lastTarget: EventTarget | null = null;

    const setCursorClasses = (cls: string, on: boolean) => {
      dot.classList.toggle(cls, on);
      ring.classList.toggle(cls, on);
    };

    const position = (x: number, y: number) => {
      const dpr = window.devicePixelRatio || 1;
      const sx = Math.round(x * dpr) / dpr;
      const sy = Math.round(y * dpr) / dpr;
      const tr = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%)`;
      dot.style.transform = tr;
      ring.style.transform = tr;
    };

    const handleMove = (ev: PointerEvent) => {
      if (ev.pointerType !== 'mouse') return;
      const list = typeof ev.getCoalescedEvents === 'function' ? ev.getCoalescedEvents() : null;
      const latest = list && list.length ? list[list.length - 1] : ev;

      position(latest.clientX, latest.clientY);

      if (!customEnabled) {
        customEnabled = true;
        root.classList.add('custom-cursor');
      }
      if (!isVisible) {
        isVisible = true;
        setCursorClasses('is-visible', true);
      }

      if (ev.target !== lastTarget) {
        lastTarget = ev.target;
        const target = ev.target as Element | null;
        const nextInteractive = Boolean(target?.closest?.(INTERACTIVE_SELECTOR));
        if (nextInteractive !== isInteractive) {
          isInteractive = nextInteractive;
          setCursorClasses('is-interactive', nextInteractive);
        }
      }
    };

    const onDown = () => {
      if (!isPressed) {
        isPressed = true;
        setCursorClasses('is-pressed', true);
      }
    };

    const onUp = () => {
      if (isPressed) {
        isPressed = false;
        setCursorClasses('is-pressed', false);
      }
    };

    const onLeave = () => {
      if (isVisible) {
        isVisible = false;
        setCursorClasses('is-visible', false);
      }
    };

    const onEnter = () => {
      if (customEnabled && !isVisible) {
        isVisible = true;
        setCursorClasses('is-visible', true);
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
      root.classList.remove('custom-cursor');
      setCursorClasses('is-visible', false);
      setCursorClasses('is-interactive', false);
      setCursorClasses('is-pressed', false);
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
