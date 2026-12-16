import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, ArrowUpRight, FlaskConical, Github, Layers, X } from 'lucide-react';
import { PROJECTS, type ProjectItem } from '../data/portfolio';
import { CaseStudySandbox } from './CaseStudySandbox';
import { playClick } from '../utils/sound';

interface CaseStudyDrawerProps {
  project: ProjectItem | null;
  onClose: () => void;
  onSelectProject: (project: ProjectItem) => void;
}

export function CaseStudyDrawer({ project, onClose, onSelectProject }: CaseStudyDrawerProps) {
  const [direction, setDirection] = useState<1 | -1>(1);
  const [activeTab, setActiveTab] = useState<'overview' | 'sandbox'>('overview');
  const reduced = useReducedMotion();

  useEffect(() => {
    setActiveTab('overview');
  }, [project?.id]);

  useEffect(() => {
    if (!project) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [project, onClose]);

  const currentIndex = project ? PROJECTS.findIndex((p) => p.id === project.id) : -1;

  const navigate = (delta: 1 | -1) => {
    if (currentIndex < 0) return;
    playClick();
    setDirection(delta);
    const nextIndex = (currentIndex + delta + PROJECTS.length) % PROJECTS.length;
    onSelectProject(PROJECTS[nextIndex]);
  };

  // Direction-aware view swap variants (Choreograph skill Step 5)
  const slideVariants = {
    enter: (dir: number) =>
      reduced ? { opacity: 0 } : { x: dir > 0 ? 28 : -28, opacity: 0 },
    center: { x: 0, opacity: 1 },
    exit: (dir: number) =>
      reduced ? { opacity: 0 } : { x: dir > 0 ? -28 : 28, opacity: 0 },
  };

  return (
    <AnimatePresence>
      {project && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="case-study-title"
        >
          {/* Backdrop synced with drawer timing */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
            onClick={onClose}
            className="fixed inset-0 bg-[#0B0B0A]/78 backdrop-blur-sm"
            aria-hidden="true"
          />

          {/* Drawer panel — exits same side it entered */}
          <motion.aside
            initial={reduced ? { opacity: 0 } : { x: '100%' }}
            animate={reduced ? { opacity: 1 } : { x: '0%' }}
            exit={reduced ? { opacity: 0 } : { x: '100%' }}
            transition={{ duration: 0.42, ease: [0.32, 0.72, 0, 1] }}
            className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-[rgba(244,241,234,0.14)] bg-[#11110F] text-[#F4F1EA]"
          >
            {/* Drawer Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-[rgba(244,241,234,0.11)] px-6 py-4 sm:px-8">
              <div className="flex items-center gap-3">
                <span className="font-mono-data text-xs text-[#EB5E28]">
                  Case Study · {currentIndex + 1}/{PROJECTS.length}
                </span>
                <span className="font-mono-data text-xs text-[#A5A196]">{project.year}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="pressable inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[rgba(244,241,234,0.14)] bg-[#191916] text-[#F4F1EA] hover:border-[rgba(244,241,234,0.3)]"
                  aria-label="Previous case study"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate(1)}
                  className="pressable inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[rgba(244,241,234,0.14)] bg-[#191916] text-[#F4F1EA] hover:border-[rgba(244,241,234,0.3)]"
                  aria-label="Next case study"
                >
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="pressable ml-1 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[rgba(244,241,234,0.18)] bg-[#F4F1EA] text-[#0B0B0A] hover:bg-[#EB5E28]"
                  aria-label="Close case study drawer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Body with direction-aware transitions */}
            <div className="flex-1 overflow-y-auto px-6 py-7 sm:px-8">
              <AnimatePresence mode="wait" custom={direction}>
                <motion.div
                  key={project.id}
                  custom={direction}
                  variants={slideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
                  className="space-y-7"
                >
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div className="space-y-2">
                      <h2
                        id="case-study-title"
                        className="font-display text-3xl font-bold tracking-[-0.03em] text-[#F4F1EA] sm:text-4xl"
                      >
                        {project.title}
                      </h2>
                      <p className="text-sm text-[#A5A196]">
                        {project.role} · {project.client}
                      </p>
                    </div>

                    {/* Overview | Live Sandbox Switcher */}
                    <div
                      role="tablist"
                      aria-label="Case study view mode"
                      className="inline-flex rounded-full border border-[rgba(244,241,234,0.14)] bg-[#171714] p-1"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'overview'}
                        onClick={() => {
                          playClick();
                          setActiveTab('overview');
                        }}
                        className={`pressable h-8 cursor-pointer rounded-full px-3.5 text-xs font-medium ${
                          activeTab === 'overview'
                            ? 'bg-[#F4F1EA] text-[#0B0B0A] font-semibold'
                            : 'text-[#A5A196] hover:text-[#F4F1EA]'
                        }`}
                      >
                        Overview
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === 'sandbox'}
                        onClick={() => {
                          playClick();
                          setActiveTab('sandbox');
                        }}
                        className={`pressable inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-medium ${
                          activeTab === 'sandbox'
                            ? 'bg-[#EB5E28] text-[#0B0B0A] font-semibold'
                            : 'text-[#A5A196] hover:text-[#F4F1EA]'
                        }`}
                      >
                        <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Live Sandbox</span>
                      </button>
                    </div>
                  </div>

                  {activeTab === 'sandbox' ? (
                    <div className="space-y-5">
                      <CaseStudySandbox projectId={project.id} />
                      <p className="text-xs leading-relaxed text-[#A5A196]">
                        Interactive client-side simulation demonstrating the core runtime interaction
                        and performance mechanics engineered for {project.title}.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-hidden rounded-xl border border-[rgba(244,241,234,0.11)] bg-[#181815]">
                      <img
                        src={project.image}
                        alt={project.imageAlt}
                        className="aspect-[16/9] w-full object-cover"
                      />
                    </div>
                  )}

                  <dl className="grid grid-cols-3 gap-4 rounded-xl border border-[rgba(244,241,234,0.11)] bg-[#161613] p-5">
                    {project.metrics.map((metric) => (
                      <div key={metric.label}>
                        <dt className="text-xs text-[#A5A196]">{metric.label}</dt>
                        <dd className="font-mono-data mt-1 text-lg font-semibold text-[#F4F1EA] sm:text-xl">
                          {metric.value}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <p className="text-base leading-[1.68] text-[#D4D0C5]">{project.description}</p>

                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div className="space-y-2 rounded-xl border border-[rgba(244,241,234,0.1)] bg-[#151512] p-5">
                      <h3 className="font-display text-base font-semibold text-[#F4F1EA]">
                        The Bottleneck
                      </h3>
                      <p className="text-sm leading-[1.65] text-[#A5A196]">{project.challenge}</p>
                    </div>
                    <div className="space-y-2 rounded-xl border border-[rgba(244,241,234,0.1)] bg-[#151512] p-5">
                      <h3 className="font-display text-base font-semibold text-[#F4F1EA]">
                        Engineering Approach
                      </h3>
                      <p className="text-sm leading-[1.65] text-[#A5A196]">{project.solution}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h3 className="font-display flex items-center gap-2 text-lg font-semibold text-[#F4F1EA]">
                      <Layers className="h-4 w-4 text-[#EB5E28]" aria-hidden="true" />
                      <span>System Architecture</span>
                    </h3>
                    <ul className="space-y-2.5 border-t border-[rgba(244,241,234,0.11)] pt-4">
                      {project.architecture.map((line) => (
                        <li
                          key={line}
                          className="flex items-start gap-3 text-sm leading-[1.6] text-[#D4D0C5]"
                        >
                          <span
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#EB5E28]"
                            aria-hidden="true"
                          />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-3">
                    <h3 className="font-display text-base font-semibold text-[#F4F1EA]">
                      Stack &amp; Runtime
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {project.stack.map((item) => (
                        <span
                          key={item}
                          className="font-mono-data rounded-full border border-[rgba(244,241,234,0.14)] bg-[#0B0B0A] px-3.5 py-1.5 text-xs text-[#F4F1EA]"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Footer Action Strip */}
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[rgba(244,241,234,0.11)] bg-[#0E0E0C] px-6 py-4 sm:px-8">
              <a
                href={project.repoUrl}
                target="_blank"
                rel="noreferrer"
                className="pressable inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[rgba(244,241,234,0.18)] px-5 text-sm font-medium text-[#F4F1EA] hover:border-[rgba(244,241,234,0.38)]"
              >
                <Github className="h-4 w-4" aria-hidden="true" />
                <span>View Architecture Notes</span>
              </a>

              <a
                href={project.liveUrl}
                target="_blank"
                rel="noreferrer"
                className="pressable inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#EB5E28] px-6 text-sm font-semibold text-[#0B0B0A] hover:bg-[#F47442]"
              >
                <span>Launch Production Preview</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
