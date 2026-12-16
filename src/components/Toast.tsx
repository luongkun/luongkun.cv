import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  title: string;
  description?: string;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

/**
 * Sonner-inspired interruptible toast:
 * Enters and exits from bottom, pauses timer when tab is hidden, smooth ease curve.
 */
export function Toast({ toast, onDismiss }: ToastProps) {
  useEffect(() => {
    if (!toast) return;
    let remaining = 3400;
    let lastTick = Date.now();

    const interval = window.setInterval(() => {
      if (document.hidden) {
        lastTick = Date.now();
        return;
      }
      const now = Date.now();
      remaining -= now - lastTick;
      lastTick = now;
      if (remaining <= 0) {
        onDismiss();
      }
    }, 120);

    return () => window.clearInterval(interval);
  }, [toast, onDismiss]);

  return (
    <div
      className="pointer-events-none fixed top-20 right-5 left-5 z-[65] flex justify-end sm:left-auto"
      aria-live="polite"
      aria-atomic="true"
    >
      <AnimatePresence mode="popLayout">
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -14, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
            className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-[rgba(235,94,40,0.38)] bg-[#141411] px-4 py-3.5 text-[#F4F1EA] shadow-[0_22px_50px_rgba(0,0,0,0.85)]"
          >
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#EB5E28]/15 text-[#EB5E28]">
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#F4F1EA]">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-[#A5A196]">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onDismiss}
              className="pressable inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#A5A196] hover:bg-[#23231F] hover:text-[#F4F1EA]"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
