import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'motion/react';
import { Command, FileText, Menu, Volume2, VolumeX, X } from 'lucide-react';
import { SITE_META } from '../data/portfolio';
import { isSoundEnabled, playClick, setSoundEnabled } from '../utils/sound';

interface NavbarProps {
  onOpenCommand: () => void;
  onOpenResume: () => void;
}

const NAV_LINKS = [
  { label: 'Profile', href: '#about' },
  { label: 'Work', href: '#work' },
  { label: 'Archive', href: '#archive' },
  { label: 'Craft Lab', href: '#craft' },
  { label: 'Experience', href: '#experience' },
  { label: 'Contact', href: '#contact' },
];

function formatStudioTime(date: Date): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: SITE_META.timezone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(date);
}

export function Navbar({ onOpenCommand, onOpenResume }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [soundOn, setSoundOn] = useState(() => isSoundEnabled());
  const [studioTime, setStudioTime] = useState(() => formatStudioTime(new Date()));

  const toggleSound = () => {
    const next = setSoundEnabled(!soundOn);
    setSoundOn(next);
  };

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 280,
    damping: 36,
    restDelta: 0.001,
  });

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!document.hidden) {
        setStudioTime(formatStudioTime(new Date()));
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [mobileOpen]);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[70] focus:rounded-md focus:bg-[#EB5E28] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#0B0B0A]"
      >
        Skip to main content
      </a>

      <header
        className={`fixed top-0 right-0 left-0 z-40 border-b transition-[background-color,border-color] duration-200 ${
          scrolled
            ? 'border-[rgba(244,241,234,0.11)] bg-[#0B0B0A]/94'
            : 'border-transparent bg-transparent'
        }`}
      >
        {/* GPU-composited scroll progress hairline */}
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 left-0 h-[2px] origin-left bg-[#EB5E28]"
          style={{ scaleX: smoothProgress }}
        />

        <div className="mx-auto flex h-16 max-w-[1380px] items-center justify-between px-5 sm:px-8 lg:px-12">
          {/* Brand Monogram */}
          <a
            href="#top"
            className="pressable group inline-flex items-center gap-3 text-[#F4F1EA] focus-visible:outline-[#EB5E28]"
            aria-label="Luong Kun — Back to top"
          >
            <span className="relative flex h-8 w-8 items-center justify-center rounded-md border border-[rgba(244,241,234,0.16)] bg-[#131311]">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M3 2.5H5.5V11H12.5V13.5H3V2.5Z" fill="#F4F1EA" />
                <circle cx="11.5" cy="4.5" r="2" fill="#EB5E28" />
              </svg>
            </span>
            <span className="font-display text-[15px] font-semibold tracking-[-0.02em]">
              {SITE_META.handle}
            </span>
          </a>

          {/* Primary Navigation */}
          <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex xl:gap-7">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => playClick()}
                className="editorial-link whitespace-nowrap text-sm font-medium text-[#A5A196] hover:text-[#F4F1EA]"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={onOpenResume}
              className="editorial-link cursor-pointer gap-1.5 whitespace-nowrap text-sm font-medium text-[#F4F1EA] hover:text-[#F47442]"
            >
              <FileText className="h-3.5 w-3.5 text-[#EB5E28]" aria-hidden="true" />
              <span>Resume</span>
            </button>
          </nav>

          {/* Studio Telemetry + Sound + Command Trigger */}
          <div className="flex items-center gap-2.5">
            <div
              className="hidden items-center gap-2 border-r border-[rgba(244,241,234,0.11)] pr-3 text-xs text-[#A5A196] xl:flex"
              title="Local time in Ho Chi Minh City (UTC+7)"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#4ADE80]" aria-hidden="true" />
              <span className="font-mono-data tracking-tight">HCMC {studioTime}</span>
            </div>

            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={soundOn}
              aria-label={soundOn ? 'Mute UI micro-sounds' : 'Enable UI micro-sounds'}
              title={soundOn ? 'Sound: On' : 'Sound: Off (click to enable)'}
              className={`pressable inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border ${
                soundOn
                  ? 'border-[#EB5E28]/70 bg-[#EB5E28]/14 text-[#EB5E28]'
                  : 'border-[rgba(244,241,234,0.14)] bg-[#131311] text-[#A5A196] hover:border-[rgba(244,241,234,0.3)] hover:text-[#F4F1EA]'
              }`}
            >
              {soundOn ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={onOpenCommand}
              className="pressable inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-[rgba(244,241,234,0.14)] bg-[#131311] px-3.5 text-xs font-medium text-[#F4F1EA] hover:border-[rgba(244,241,234,0.3)] hover:bg-[#1B1B18]"
              aria-label="Open quick navigation palette (Ctrl+K)"
            >
              <Command className="h-3.5 w-3.5 text-[#EB5E28]" aria-hidden="true" />
              <span className="hidden sm:inline">Jump</span>
              <kbd className="font-mono-data rounded bg-[#0B0B0A] px-1.5 py-0.5 text-[11px] text-[#A5A196]">
                K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="pressable inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[rgba(244,241,234,0.14)] bg-[#131311] text-[#F4F1EA] lg:hidden"
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav-drawer"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Full-Screen Editorial Drawer — one entrance per container, no nested item stagger */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
            initial={{ opacity: 0, y: '-6%' }}
            animate={{ opacity: 1, y: '0%' }}
            exit={{ opacity: 0, y: '-4%' }}
            transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
            className="fixed inset-0 z-50 flex flex-col justify-between bg-[#0B0B0A] px-6 pt-24 pb-10 lg:hidden"
          >
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="pressable absolute top-3 right-5 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full border border-[rgba(244,241,234,0.16)] bg-[#131311] text-[#F4F1EA]"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>

            <nav className="flex flex-col border-t border-[rgba(244,241,234,0.11)]">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="font-display flex min-h-[64px] items-center justify-between border-b border-[rgba(244,241,234,0.11)] text-3xl font-semibold tracking-[-0.025em] text-[#F4F1EA]"
                >
                  <span>{link.label}</span>
                  <span className="text-sm font-normal text-[#EB5E28]">→</span>
                </a>
              ))}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenResume();
                }}
                className="font-display flex min-h-[64px] w-full cursor-pointer items-center justify-between border-b border-[rgba(244,241,234,0.11)] text-left text-3xl font-semibold tracking-[-0.025em] text-[#EB5E28]"
              >
                <span>Resume / PDF</span>
                <FileText className="h-5 w-5" aria-hidden="true" />
              </button>
            </nav>

            <div className="space-y-2 border-t border-[rgba(244,241,234,0.11)] pt-6 text-sm text-[#A5A196]">
              <p className="font-mono-data text-xs text-[#F4F1EA]">
                {SITE_META.location} · {studioTime}
              </p>
              <p>{SITE_META.availability}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
