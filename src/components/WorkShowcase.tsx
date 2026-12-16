import { useRef } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { PROJECTS, type ProjectItem } from '../data/portfolio';

interface WorkShowcaseProps {
  onSelectProject: (project: ProjectItem) => void;
}

interface RevealPlateProps {
  src: string;
  alt: string;
  aspectClass: string;
}

/**
 * Curtain clip-path image reveal firing once on viewport entry.
 * Under prefers-reduced-motion, skips clip-path and settles immediately.
 */
function RevealPlate({ src, alt, aspectClass }: RevealPlateProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-70px' });
  const reduced = useReducedMotion();

  return (
    <div
      ref={ref}
      className={`relative overflow-hidden rounded-xl bg-[#161613] ${aspectClass}`}
    >
      <motion.div
        initial={reduced ? { opacity: 0 } : { clipPath: 'inset(0 0 100% 0)', scale: 1.04 }}
        animate={
          inView
            ? reduced
              ? { opacity: 1 }
              : { clipPath: 'inset(0 0 0% 0)', scale: 1 }
            : undefined
        }
        transition={{ duration: 0.68, ease: [0.77, 0, 0.175, 1] }}
        className="h-full w-full"
      >
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className="card-image-zoom h-full w-full object-cover object-center"
        />
      </motion.div>
    </div>
  );
}

export function WorkShowcase({ onSelectProject }: WorkShowcaseProps) {
  const [flagship, second, third, fourth] = PROJECTS;

  const handleCardPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <section
      id="work"
      className="border-b border-[rgba(244,241,234,0.11)] py-24 sm:py-32"
      aria-labelledby="work-heading"
    >
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
        {/* Section header — clean editorial layout, zero eyebrow/kicker */}
        <div className="mb-14 flex flex-col justify-between gap-6 border-b border-[rgba(244,241,234,0.11)] pb-8 md:flex-row md:items-end">
          <h2
            id="work-heading"
            className="font-display text-[clamp(2.25rem,5vw,4rem)] leading-[0.98] font-bold tracking-[-0.03em] text-[#F4F1EA]"
          >
            Selected Work
          </h2>
          <p className="max-w-[44ch] text-base leading-relaxed text-[#A5A196]">
            Production systems and flagship digital products built end-to-end — from edge data
            pipelines to compositor-locked interactive frontends.
          </p>
        </div>

        {/* Asymmetric Editorial Composition */}
        <div className="space-y-8">
          {/* 1. Flagship Full-Width 7 / 5 Feature */}
          <article
            onPointerMove={handleCardPointerMove}
            className="spotlight-card depth-surface card-lift group rounded-2xl border border-[rgba(244,241,234,0.13)] p-5 hover:border-[rgba(244,241,234,0.26)] sm:p-7 lg:p-8"
          >
            <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-12 lg:gap-10">
              <div className="lg:col-span-7">
                <button
                  type="button"
                  onClick={() => onSelectProject(flagship)}
                  className="block w-full cursor-pointer text-left focus-visible:outline-[#EB5E28]"
                  aria-label={`Open ${flagship.title} case study`}
                >
                  <RevealPlate
                    src={flagship.image}
                    alt={flagship.imageAlt}
                    aspectClass="aspect-[16/10]"
                  />
                </button>
              </div>

              <div className="flex flex-col justify-between space-y-6 lg:col-span-5">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A5A196]">
                    <span className="font-mono-data text-[#EB5E28]">{flagship.category}</span>
                    <span className="font-mono-data">
                      {flagship.client} · {flagship.year}
                    </span>
                  </div>

                  <h3 className="font-display text-3xl font-bold tracking-[-0.025em] text-[#F4F1EA] sm:text-4xl">
                    <button
                      type="button"
                      onClick={() => onSelectProject(flagship)}
                      className="cursor-pointer text-left transition-colors duration-200 hover:text-[#F47442]"
                    >
                      {flagship.title}
                    </button>
                  </h3>

                  <p className="text-base leading-[1.6] text-[#A5A196]">{flagship.summary}</p>
                </div>

                {/* Proof metrics */}
                <dl className="grid grid-cols-3 gap-4 border-y border-[rgba(244,241,234,0.11)] py-4">
                  {flagship.metrics.map((metric) => (
                    <div key={metric.label}>
                      <dt className="text-xs text-[#A5A196]">{metric.label}</dt>
                      <dd className="font-mono-data mt-1 text-base font-medium text-[#F4F1EA] sm:text-lg">
                        {metric.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap gap-2">
                    {flagship.stack.slice(0, 4).map((tech) => (
                      <span
                        key={tech}
                        className="rounded-full border border-[rgba(244,241,234,0.13)] bg-[#0B0B0A]/70 px-3 py-1 text-xs text-[#A5A196] backdrop-blur-sm"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectProject(flagship)}
                    className="pressable inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-[#F4F1EA] px-5 text-sm font-semibold text-[#0B0B0A] hover:bg-[#EB5E28]"
                  >
                    <span>Read Case Study</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </article>

          {/* 2 & 3. Asymmetric 7 / 5 Split Pair */}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            {[
              { project: second, spanClass: 'lg:col-span-7', aspect: 'aspect-[16/10]' },
              { project: third, spanClass: 'lg:col-span-5', aspect: 'aspect-[16/10] lg:aspect-[5/4]' },
            ].map(({ project, spanClass, aspect }) => (
              <article
                key={project.id}
                onPointerMove={handleCardPointerMove}
                className={`spotlight-card depth-surface card-lift group flex flex-col justify-between rounded-2xl border border-[rgba(244,241,234,0.13)] p-5 hover:border-[rgba(244,241,234,0.26)] sm:p-7 ${spanClass}`}
              >
                <div className="space-y-6">
                  <button
                    type="button"
                    onClick={() => onSelectProject(project)}
                    className="block w-full cursor-pointer text-left"
                    aria-label={`Open ${project.title} case study`}
                  >
                    <RevealPlate src={project.image} alt={project.imageAlt} aspectClass={aspect} />
                  </button>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#A5A196]">
                      <span className="font-mono-data text-[#EB5E28]">{project.category}</span>
                      <span className="font-mono-data">
                        {project.client} · {project.year}
                      </span>
                    </div>

                    <h3 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#F4F1EA] sm:text-3xl">
                      <button
                        type="button"
                        onClick={() => onSelectProject(project)}
                        className="cursor-pointer text-left transition-colors duration-200 hover:text-[#F47442]"
                      >
                        {project.title}
                      </button>
                    </h3>

                    <p className="text-[15px] leading-[1.6] text-[#A5A196]">{project.summary}</p>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[rgba(244,241,234,0.11)] pt-5">
                  <div className="flex items-center gap-4">
                    {project.metrics.slice(0, 2).map((m) => (
                      <div key={m.label}>
                        <span className="font-mono-data block text-sm font-medium text-[#F4F1EA]">
                          {m.value}
                        </span>
                        <span className="block text-[11px] text-[#A5A196]">{m.label}</span>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectProject(project)}
                    className="pressable inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-full border border-[rgba(244,241,234,0.18)] bg-[#0B0B0A]/75 px-4 text-sm font-medium text-[#F4F1EA] backdrop-blur-sm hover:border-[#EB5E28] hover:text-[#F47442]"
                  >
                    <span>Inspect</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>

          {/* 4. Mirrored 5 / 7 Editorial Closing Feature */}
          <article
            onPointerMove={handleCardPointerMove}
            className="spotlight-card depth-surface card-lift group rounded-2xl border border-[rgba(244,241,234,0.13)] p-5 hover:border-[rgba(244,241,234,0.26)] sm:p-7 lg:p-8"
          >
            <div className="grid grid-cols-1 items-center gap-7 lg:grid-cols-12 lg:gap-10">
              <div className="order-2 flex flex-col justify-between space-y-6 lg:order-1 lg:col-span-5">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#A5A196]">
                    <span className="font-mono-data text-[#EB5E28]">{fourth.category}</span>
                    <span className="font-mono-data">
                      {fourth.client} · {fourth.year}
                    </span>
                  </div>

                  <h3 className="font-display text-3xl font-bold tracking-[-0.025em] text-[#F4F1EA] sm:text-4xl">
                    <button
                      type="button"
                      onClick={() => onSelectProject(fourth)}
                      className="cursor-pointer text-left transition-colors duration-200 hover:text-[#F47442]"
                    >
                      {fourth.title}
                    </button>
                  </h3>

                  <p className="text-base leading-[1.6] text-[#A5A196]">{fourth.summary}</p>
                </div>

                <dl className="grid grid-cols-3 gap-4 border-y border-[rgba(244,241,234,0.11)] py-4">
                  {fourth.metrics.map((metric) => (
                    <div key={metric.label}>
                      <dt className="text-xs text-[#A5A196]">{metric.label}</dt>
                      <dd className="font-mono-data mt-1 text-base font-medium text-[#F4F1EA] sm:text-lg">
                        {metric.value}
                      </dd>
                    </div>
                  ))}
                </dl>

                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex flex-wrap gap-2">
                    {fourth.stack.slice(0, 4).map((tech) => (
                      <span
                        key={tech}
                        className="rounded-full border border-[rgba(244,241,234,0.13)] bg-[#0B0B0A]/70 px-3 py-1 text-xs text-[#A5A196] backdrop-blur-sm"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectProject(fourth)}
                    className="pressable inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-[#F4F1EA] px-5 text-sm font-semibold text-[#0B0B0A] hover:bg-[#EB5E28]"
                  >
                    <span>Read Case Study</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="order-1 lg:order-2 lg:col-span-7">
                <button
                  type="button"
                  onClick={() => onSelectProject(fourth)}
                  className="block w-full cursor-pointer text-left"
                  aria-label={`Open ${fourth.title} case study`}
                >
                  <RevealPlate
                    src={fourth.image}
                    alt={fourth.imageAlt}
                    aspectClass="aspect-[16/10]"
                  />
                </button>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
