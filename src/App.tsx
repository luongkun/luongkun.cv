import { useCallback, useEffect, useState } from 'react';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { AboutProfileSection } from './components/AboutProfileSection';
import { WorkShowcase } from './components/WorkShowcase';
import { ArchiveIndex } from './components/ArchiveIndex';
import { CraftLab } from './components/CraftLab';
import { ExperienceSection } from './components/ExperienceSection';
import { ContactSection } from './components/ContactSection';
import { CaseStudyDrawer } from './components/CaseStudyDrawer';
import { CommandPalette } from './components/CommandPalette';
import { ResumeModal } from './components/ResumeModal';
import { CinematicIntro } from './components/CinematicIntro';
import { FloatingMusicPlayer } from './components/FloatingMusicPlayer';
import { CustomCursor } from './components/CustomCursor';
import { SpatialDepthBackground } from './components/SpatialDepthBackground';
import { Toast, type ToastMessage } from './components/Toast';
import { SITE_META, type ProjectItem } from './data/portfolio';
import { useSiteStats } from './hooks/useSiteStats';
import { playDrawerOpen, playSuccess } from './utils/sound';

function isDirectResumeRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.pathname === '/resume' || window.location.hash === '#resume';
}

export default function App() {
  const [introVisible, setIntroVisible] = useState(() => !isDirectResumeRoute());
  const [heroReplayKey, setHeroReplayKey] = useState(0);
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [commandOpen, setCommandOpen] = useState(false);
  const [resumeOpen, setResumeOpen] = useState(() => isDirectResumeRoute());
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const siteStats = useSiteStats();

  const showToast = useCallback((title: string, description?: string) => {
    playSuccess();
    setToast({ id: Date.now(), title, description });
  }, []);

  const handleEnterFromIntro = useCallback(() => {
    setIntroVisible(false);
    setHeroReplayKey((k) => k + 1);
  }, []);

  const handleReplayIntro = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    setIntroVisible(true);
  }, []);

  const handleSelectProject = useCallback((project: ProjectItem) => {
    playDrawerOpen();
    setSelectedProject(project);
  }, []);

  const handleOpenResume = useCallback(() => {
    playDrawerOpen();
    setResumeOpen(true);
  }, []);

  const handleCopyEmail = useCallback(() => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(SITE_META.email).catch(() => {});
    }
    showToast('Email copied to clipboard', SITE_META.email);
  }, [showToast]);

  const handleCopyDiscordInvite = useCallback(() => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(SITE_META.discordInviteUrl).catch(() => {});
    }
    showToast('Discord invite copied', SITE_META.discordInviteUrl);
  }, [showToast]);

  // Global Cmd+K / Ctrl+K shortcut — instant response (0ms animation)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (introVisible) {
          setIntroVisible(false);
        }
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [introVisible]);

  return (
    <div className="relative min-h-screen bg-transparent text-[#F4F1EA]">
      <SpatialDepthBackground />
      <CustomCursor />
      <CinematicIntro visible={introVisible} onEnter={handleEnterFromIntro} />

      <div className="no-print relative z-10">
        <Navbar onOpenCommand={() => setCommandOpen(true)} onOpenResume={handleOpenResume} />

        <main id="main-content">
          <Hero key={heroReplayKey} onCopyEmail={handleCopyEmail} />
          <AboutProfileSection
            onOpenResume={handleOpenResume}
            onCopyDiscordInvite={handleCopyDiscordInvite}
            siteStats={siteStats}
          />
          <WorkShowcase onSelectProject={handleSelectProject} />
          <ArchiveIndex />
          <CraftLab />
          <ExperienceSection onOpenResume={handleOpenResume} />
        </main>

        <ContactSection
          onCopyEmail={handleCopyEmail}
          onReplayIntro={handleReplayIntro}
          onNotify={showToast}
          siteStats={siteStats}
        />

        <CaseStudyDrawer
          project={selectedProject}
          onClose={() => setSelectedProject(null)}
          onSelectProject={setSelectedProject}
        />

        <CommandPalette
          open={commandOpen}
          onClose={() => setCommandOpen(false)}
          onSelectProject={handleSelectProject}
          onOpenResume={handleOpenResume}
          onReplayIntro={handleReplayIntro}
          onCopyEmail={handleCopyEmail}
        />

        <FloatingMusicPlayer visible={!introVisible} />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </div>

      <ResumeModal open={resumeOpen} onClose={() => setResumeOpen(false)} />
    </div>
  );
}
