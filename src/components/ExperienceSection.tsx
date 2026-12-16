import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, FileText } from 'lucide-react';
import { EXPERIENCE } from '../data/portfolio';
import { playThock } from '../utils/sound';

interface ExperienceSectionProps {
  onOpenResume: () => void;
}

const PRINCIPLES = [
  {
    title: 'Compositor-first motion',
    body: 'Transform, opacity, and clip-path by default — keeping 120Hz fluidity even while data hydrates.',
  },
  {
    title: 'End-to-end architecture',
    body: 'Database indexing, edge workers, and pixel-level UI craft live under one mental model with zero handoff friction.',
  },
  {
    title: 'Unseen details compound',
    body: 'Origin-aware popovers, instant keyboard shortcuts, verified contrast ratios, and graceful reduced-motion states.',
  },
];

export function ExperienceSection({ onOpenResume }: ExperienceSectionProps) {
  const [expandedId, setExpandedId] = useState<string>(EXPERIENCE[0].id);

  return (
    <section
      id="experience"
      className="border-b border-[rgba(244,241,234,0.11)] py-24 sm:py-32"
      aria-labelledby="experience-heading"
    >
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Left Sticky Editorial Column */}
          <div className="space-y-8 lg:sticky lg:top-24 lg:col-span-5 lg:self-start">
            <div className="space-y-4">
              <h2
                id="experience-heading"
                className="font-display text-[clamp(2.25rem,4.8vw,3.75rem)] leading-[0.98] font-bold tracking-[-0.03em] text-[#F4F1EA]"
              >
                Track Record &amp; Craft Ethos
              </h2>
              <p className="max-w-[42ch] text-base leading-[1.65] text-[#A5A196]">
                Five years bridging systems engineering and tactile product design for developer
                tools, cloud infrastructure, and creative software.
              </p>
            </div>

            <div className="space-y-5 border-t border-[rgba(244,241,234,0.11)] pt-7">
              {PRINCIPLES.map((item) => (
                <div key={item.title} className="space-y-1">
                  <h3 className="font-display text-base font-semibold text-[#F4F1EA]">
                    {item.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-[#A5A196]">{item.body}</p>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={onOpenResume}
              className="pressable inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-full border border-[rgba(244,241,234,0.18)] bg-[#131311]/75 px-5 text-sm font-medium text-[#F4F1EA] backdrop-blur-md hover:border-[#EB5E28] hover:text-[#F47442]"
            >
              <FileText className="h-4 w-4 text-[#EB5E28]" aria-hidden="true" />
              <span>View Printable Resume / PDF</span>
            </button>
          </div>

          {/* Right Expandable Chronological Ledger */}
          <div className="divide-y divide-[rgba(244,241,234,0.11)] border-y border-[rgba(244,241,234,0.11)] lg:col-span-7">
            {EXPERIENCE.map((exp) => {
              const isOpen = expandedId === exp.id;
              return (
                <article key={exp.id}>
                  <button
                    type="button"
                    onClick={() => {
                      playThock();
                      setExpandedId(isOpen ? '' : exp.id);
                    }}
                    aria-expanded={isOpen}
                    aria-controls={`exp-detail-${exp.id}`}
                    className="group flex w-full cursor-pointer flex-col gap-3 py-7 text-left sm:flex-row sm:items-start sm:justify-between sm:gap-6"
                  >
                    <div className="space-y-1.5">
                      <span className="font-mono-data block text-xs text-[#EB5E28]">
                        {exp.period}
                      </span>
                      <h3 className="font-display text-xl font-semibold tracking-[-0.02em] text-[#F4F1EA] transition-colors duration-150 group-hover:text-[#F47442] sm:text-2xl">
                        {exp.role}
                      </h3>
                      <p className="text-sm text-[#A5A196]">
                        {exp.company} · {exp.location}
                      </p>
                    </div>

                    <span
                      className={`mt-1 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[rgba(244,241,234,0.14)] bg-[#131311]/75 text-[#F4F1EA] backdrop-blur-sm transition-transform duration-200 ${
                        isOpen ? 'rotate-180 border-[#EB5E28] text-[#EB5E28]' : ''
                      }`}
                      aria-hidden="true"
                    >
                      <ChevronDown className="h-4 w-4" />
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`exp-detail-${exp.id}`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                        className="overflow-hidden"
                      >
                        <div className="space-y-4 pb-8">
                          <p className="max-w-[60ch] text-sm leading-[1.68] text-[#D4D0C5]">
                            {exp.summary}
                          </p>
                          <ul className="space-y-2.5">
                            {exp.highlights.map((hl) => (
                              <li
                                key={hl}
                                className="flex items-start gap-3 text-sm leading-relaxed text-[#A5A196]"
                              >
                                <span
                                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#EB5E28]"
                                  aria-hidden="true"
                                />
                                <span>{hl}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
