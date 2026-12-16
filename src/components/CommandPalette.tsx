import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Copy, ExternalLink, FileText, Film, FolderOpen, Hash, Search, X } from 'lucide-react';
import { PROJECTS, SITE_META, type ProjectItem } from '../data/portfolio';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  onSelectProject: (project: ProjectItem) => void;
  onOpenResume: () => void;
  onReplayIntro: () => void;
  onCopyEmail: () => void;
}

interface CommandAction {
  id: string;
  label: string;
  group: 'Navigation' | 'Case Studies' | 'Actions';
  shortcut?: string;
  icon: 'section' | 'project' | 'copy' | 'resume' | 'intro' | 'discord';
  run: () => void;
}

/**
 * Keyboard-triggered Command Palette — opens and closes with 0ms delay (Raycast principle:
 * never animate 100+/day keyboard actions).
 */
export function CommandPalette({
  open,
  onClose,
  onSelectProject,
  onOpenResume,
  onReplayIntro,
  onCopyEmail,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const actions = useMemo<CommandAction[]>(() => {
    const jump = (selector: string) => {
      onClose();
      const target = document.querySelector(selector);
      target?.scrollIntoView({ behavior: 'smooth' });
    };

    return [
      {
        id: 'nav-about',
        label: 'Jump to Profile & Gaming ID Dossier',
        group: 'Navigation',
        icon: 'section',
        run: () => jump('#about'),
      },
      {
        id: 'nav-work',
        label: 'Jump to Selected Work',
        group: 'Navigation',
        icon: 'section',
        run: () => jump('#work'),
      },
      {
        id: 'nav-archive',
        label: 'Jump to Open Source & Experiments',
        group: 'Navigation',
        icon: 'section',
        run: () => jump('#archive'),
      },
      {
        id: 'nav-craft',
        label: 'Jump to Capabilities & Craft Lab',
        group: 'Navigation',
        icon: 'section',
        run: () => jump('#craft'),
      },
      {
        id: 'nav-exp',
        label: 'Jump to Experience & Craft Ethos',
        group: 'Navigation',
        icon: 'section',
        run: () => jump('#experience'),
      },
      {
        id: 'nav-contact',
        label: 'Jump to Contact & Project Brief',
        group: 'Navigation',
        icon: 'section',
        run: () => jump('#contact'),
      },
      ...PROJECTS.map((project) => ({
        id: `proj-${project.id}`,
        label: `Inspect Case Study — ${project.title}`,
        group: 'Case Studies' as const,
        icon: 'project' as const,
        run: () => {
          onClose();
          onSelectProject(project);
        },
      })),
      {
        id: 'act-resume',
        label: 'Open Printable Resume / Save PDF',
        group: 'Actions',
        icon: 'resume',
        run: () => {
          onClose();
          onOpenResume();
        },
      },
      {
        id: 'act-discord',
        label: 'Join Discord Server (Mix Client)',
        group: 'Actions',
        icon: 'discord',
        run: () => {
          onClose();
          window.open(SITE_META.discordInviteUrl, '_blank', 'noopener,noreferrer');
        },
      },
      {
        id: 'act-intro',
        label: 'Replay Cinematic Studio Intro',
        group: 'Actions',
        icon: 'intro',
        run: () => {
          onClose();
          onReplayIntro();
        },
      },
      {
        id: 'act-email',
        label: `Copy email (${SITE_META.email})`,
        group: 'Actions',
        shortcut: 'C',
        icon: 'copy',
        run: () => {
          onClose();
          onCopyEmail();
        },
      },
    ];
  }, [onClose, onCopyEmail, onOpenResume, onReplayIntro, onSelectProject]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter(
      (a) => a.label.toLowerCase().includes(q) || a.group.toLowerCase().includes(q)
    );
  }, [actions, query]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setSelectedIndex(0);
    inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) =>
          filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0
        );
      } else if (e.key === 'Enter' && filtered[selectedIndex]) {
        e.preventDefault();
        filtered[selectedIndex].run();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, filtered, selectedIndex, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center bg-[#0B0B0A]/75 px-4 pt-[14vh] backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Quick navigation command palette"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-[rgba(244,241,234,0.18)] bg-[#131311] shadow-[0_28px_64px_rgba(0,0,0,0.75)]"
      >
        <div className="flex items-center gap-3 border-b border-[rgba(244,241,234,0.11)] px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-[#EB5E28]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to section, open case study, or copy email..."
            className="w-full bg-transparent text-sm text-[#F4F1EA] placeholder:text-[#7C786E] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-[#A5A196] hover:bg-[#1E1E1A] hover:text-[#F4F1EA]"
            aria-label="Close palette"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <ul className="max-h-[340px] overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <li className="px-4 py-8 text-center text-sm text-[#A5A196]">
              No matching commands found.
            </li>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === selectedIndex;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setSelectedIndex(idx)}
                    onClick={item.run}
                    className={`flex w-full cursor-pointer items-center justify-between rounded-lg px-3.5 py-2.5 text-left text-sm ${
                      active ? 'bg-[#1E1E1A] text-[#F4F1EA]' : 'text-[#A5A196]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      {item.icon === 'section' && (
                        <Hash className="h-4 w-4 text-[#EB5E28]" aria-hidden="true" />
                      )}
                      {item.icon === 'project' && (
                        <FolderOpen className="h-4 w-4 text-[#EB5E28]" aria-hidden="true" />
                      )}
                      {item.icon === 'copy' && (
                        <Copy className="h-4 w-4 text-[#EB5E28]" aria-hidden="true" />
                      )}
                      {item.icon === 'resume' && (
                        <FileText className="h-4 w-4 text-[#EB5E28]" aria-hidden="true" />
                      )}
                      {item.icon === 'intro' && (
                        <Film className="h-4 w-4 text-[#EB5E28]" aria-hidden="true" />
                      )}
                      {item.icon === 'discord' && (
                        <ExternalLink className="h-4 w-4 text-[#EB5E28]" aria-hidden="true" />
                      )}
                      <span>{item.label}</span>
                    </span>
                    <ArrowRight
                      className={`h-3.5 w-3.5 ${active ? 'text-[#EB5E28]' : 'text-transparent'}`}
                      aria-hidden="true"
                    />
                  </button>
                </li>
              );
            })
          )}
        </ul>

        <div className="flex items-center justify-between border-t border-[rgba(244,241,234,0.11)] bg-[#0E0E0C] px-4 py-2.5 text-[11px] text-[#A5A196]">
          <span>↑↓ Navigate · Enter Select</span>
          <span>Esc Close</span>
        </div>
      </div>
    </div>
  );
}
