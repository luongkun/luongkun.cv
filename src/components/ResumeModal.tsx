import { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Printer, X } from 'lucide-react';
import { CAPABILITIES, EXPERIENCE, PROJECTS, SITE_META } from '../data/portfolio';
import { playClick } from '../utils/sound';

interface ResumeModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Executive ATS-clean Resume Sheet with dedicated @media print stylesheet
 * so "Print / Save PDF" outputs a crisp single-page black-on-white CV.
 */
export function ResumeModal({ open, onClose }: ResumeModalProps) {
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const handlePrint = () => {
    playClick();
    window.print();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          id="resume-modal-root"
          className="fixed inset-0 z-[58] flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="resume-modal-title"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            onClick={onClose}
            className="no-print fixed inset-0 bg-[#0B0B0A]/82 backdrop-blur-sm"
            aria-hidden="true"
          />

          {/* Modal Container */}
          <motion.div
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
            className="resume-sheet-shell relative z-10 flex max-h-[90vh] w-full max-w-[820px] flex-col overflow-hidden rounded-2xl border border-[rgba(244,241,234,0.18)] bg-[#141411] shadow-[0_32px_72px_rgba(0,0,0,0.8)]"
          >
            {/* Dark Studio Toolbar (hidden in print) */}
            <div className="no-print flex shrink-0 items-center justify-between border-b border-[rgba(244,241,234,0.11)] bg-[#11110F] px-5 py-3.5 sm:px-6">
              <div>
                <h2 id="resume-modal-title" className="font-display text-base font-semibold text-[#F4F1EA]">
                  Curriculum Vitae — {SITE_META.name}
                </h2>
                <p className="font-mono-data text-xs text-[#A5A196]">
                  ATS-ready print layout · Save as PDF
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="pressable inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-[#EB5E28] px-4 text-xs font-semibold text-[#0B0B0A] hover:bg-[#F47442]"
                >
                  <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Print / Save PDF</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="pressable inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[rgba(244,241,234,0.16)] bg-[#191916] text-[#F4F1EA]"
                  aria-label="Close resume view"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Paper Preview Sheet (prints cleanly at 100% full width) */}
            <div className="resume-print-area flex-1 overflow-y-auto bg-[#F8F6F1] p-6 text-[#11110F] sm:p-10">
              {/* Header */}
              <header className="flex flex-col justify-between gap-4 border-b border-[#11110F]/15 pb-5 sm:flex-row sm:items-end">
                <div>
                  <h1 className="font-display text-3xl font-bold tracking-[-0.03em] text-[#0B0B0A]">
                    {SITE_META.name}
                  </h1>
                  <p className="mt-1 text-sm font-medium text-[#4A4740]">{SITE_META.role}</p>
                </div>
                <div className="font-mono-data space-y-0.5 text-xs text-[#4A4740] sm:text-right">
                  <p>{SITE_META.location}</p>
                  <p>{SITE_META.email}</p>
                  <p>https://{SITE_META.handle} · github.com/luongkun</p>
                </div>
              </header>

              {/* Summary */}
              <section className="mt-5">
                <h3 className="font-mono-data text-[11px] font-semibold tracking-[0.08em] text-[#B84316] uppercase">
                  Profile
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#262522]">
                  Full-Stack &amp; Creative Developer with 5+ years of experience building high-throughput
                  edge cloud infrastructure, design systems, and compositor-locked 120fps interactive web
                  applications. Combines backend systems discipline (Go, TypeScript, ClickHouse, Cloudflare
                  Workers) with tactile motion engineering and WCAG AA+ frontend craft.
                </p>
              </section>

              {/* Experience */}
              <section className="mt-6">
                <h3 className="font-mono-data text-[11px] font-semibold tracking-[0.08em] text-[#B84316] uppercase">
                  Experience
                </h3>
                <div className="mt-2.5 space-y-4">
                  {EXPERIENCE.map((exp) => (
                    <div key={exp.id} className="space-y-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h4 className="text-sm font-bold text-[#0B0B0A]">
                          {exp.role} — <span className="font-medium text-[#3C3A35]">{exp.company}</span>
                        </h4>
                        <span className="font-mono-data text-xs text-[#59564E]">{exp.period}</span>
                      </div>
                      <p className="text-xs leading-relaxed text-[#3C3A35]">{exp.summary}</p>
                      <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-[#262522]">
                        {exp.highlights.map((hl) => (
                          <li key={hl}>{hl}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>

              {/* Selected Shipped Systems */}
              <section className="mt-6">
                <h3 className="font-mono-data text-[11px] font-semibold tracking-[0.08em] text-[#B84316] uppercase">
                  Selected Shipped Systems
                </h3>
                <div className="mt-2.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {PROJECTS.map((project) => (
                    <div
                      key={project.id}
                      className="rounded-lg border border-[#11110F]/12 bg-white/70 p-3"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-xs font-bold text-[#0B0B0A]">{project.title}</span>
                        <span className="font-mono-data text-[11px] text-[#59564E]">{project.year}</span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-[#3C3A35]">
                        {project.summary}
                      </p>
                      <p className="font-mono-data mt-1.5 text-[10px] text-[#B84316]">
                        {project.metrics.map((m) => `${m.label}: ${m.value}`).join(' · ')}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Technical Matrix */}
              <section className="mt-6 border-t border-[#11110F]/15 pt-4">
                <h3 className="font-mono-data text-[11px] font-semibold tracking-[0.08em] text-[#B84316] uppercase">
                  Core Technical Stack
                </h3>
                <div className="mt-2 grid grid-cols-1 gap-2 text-xs text-[#262522] sm:grid-cols-2">
                  {CAPABILITIES.map((cap) => (
                    <p key={cap.id}>
                      <strong className="font-semibold text-[#0B0B0A]">{cap.title}:</strong>{' '}
                      {cap.tools.join(', ')}
                    </p>
                  ))}
                </div>
              </section>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
