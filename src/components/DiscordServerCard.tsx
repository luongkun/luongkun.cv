import { useEffect, useState } from 'react';
import { ArrowUpRight, Check, Copy, Sparkles, Users } from 'lucide-react';
import { SITE_META } from '../data/portfolio';
import { useDiscordInvite } from '../hooks/useDiscordInvite';
import { playClick } from '../utils/sound';

interface DiscordServerCardProps {
  onCopyInvite: () => void;
}

/** Official Discord icon path for crisp monochrome / accent rendering */
export function DiscordMark({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M20.317 4.37a19.79 19.79 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.865-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.11 13.11 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .078-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.099.246.198.373.292a.077.077 0 0 1-.006.127 12.3 12.3 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.06.06 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.086-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.086-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

export function DiscordServerCard({ onCopyInvite }: DiscordServerCardProps) {
  const server = useDiscordInvite(SITE_META.discordInviteCode);
  const [iconFailed, setIconFailed] = useState(false);
  const [splashFailed, setSplashFailed] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setIconFailed(false);
  }, [server.iconUrl]);

  useEffect(() => {
    setSplashFailed(false);
  }, [server.splashUrl]);

  const handleSpotlightMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const handleCopy = () => {
    onCopyInvite();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const initials = server.name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');

  return (
    <div
      onPointerMove={handleSpotlightMove}
      className="spotlight-card depth-surface-card group relative mt-6 overflow-hidden rounded-2xl border border-[rgba(244,241,234,0.15)] transition-colors duration-200 hover:border-[rgba(235,94,40,0.45)]"
    >
      {/* Synced Server Splash / Banner Backdrop faded smoothly into obsidian */}
      {server.splashUrl && !splashFailed && (
        <div
          data-backdrop=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        >
          <img
            src={server.splashUrl}
            alt=""
            onError={() => setSplashFailed(true)}
            className="h-full w-full object-cover object-center opacity-25 transition-transform duration-700 group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0F0F0D]/90 via-[#0F0F0D]/76 to-[#0F0F0D]/42" />
        </div>
      )}

      <div className="relative z-10 flex flex-col justify-between gap-6 p-6 sm:p-7 lg:flex-row lg:items-center lg:gap-10">
        {/* Left: Synced Server Icon + Name + Description */}
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="relative h-[74px] w-[74px] shrink-0 overflow-hidden rounded-2xl border border-[rgba(244,241,234,0.2)] bg-[#1A1A17] shadow-[0_12px_30px_rgba(0,0,0,0.5)]">
            {server.iconUrl && !iconFailed ? (
              <img
                src={server.iconUrl}
                alt={`${server.name} Discord server icon`}
                onError={() => setIconFailed(true)}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center font-display text-xl font-bold text-[#F4F1EA]">
                {initials || 'MC'}
              </div>
            )}
          </div>

          <div className="min-w-0 space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(235,94,40,0.38)] bg-[#EB5E28]/14 px-2.5 py-0.5 font-mono-data text-[10px] font-medium tracking-[0.1em] text-[#F47442] uppercase">
                <DiscordMark className="h-3 w-3" />
                <span>Discord Community</span>
              </span>
              <span className="font-mono-data text-[11px] text-[#A5A196]">
                discord.gg/{server.code}
              </span>
            </div>

            <h3 className="font-display text-2xl font-bold tracking-[-0.025em] text-[#F4F1EA] sm:text-[26px]">
              {server.name}
            </h3>

            {server.description && (
              <p className="max-w-[58ch] text-sm leading-relaxed text-[#C6C2B7]">
                {server.description}
              </p>
            )}
          </div>
        </div>

        {/* Right: Realtime Member Telemetry + Join / Copy Actions */}
        <div className="flex shrink-0 flex-col items-start gap-4 lg:items-end">
          {/* Live Online / Members / Boosts Badges */}
          <div className="flex flex-wrap items-center gap-3 font-mono-data text-xs">
            <span className="inline-flex items-center gap-2 rounded-full border border-[rgba(244,241,234,0.12)] bg-[#0B0B0A]/85 px-3 py-1.5 text-[#F4F1EA]">
              <span className="h-2 w-2 rounded-full bg-[#23A55A]" aria-hidden="true" />
              <span>{server.onlineCount !== null ? `${server.onlineCount} Online` : '— Online'}</span>
            </span>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(244,241,234,0.12)] bg-[#0B0B0A]/85 px-3 py-1.5 text-[#D4D0C5]">
              <Users className="h-3.5 w-3.5 text-[#A5A196]" aria-hidden="true" />
              <span>
                {server.memberCount !== null ? `${server.memberCount} Members` : '— Members'}
              </span>
            </span>

            {server.boostCount > 0 && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(235,94,40,0.28)] bg-[#0B0B0A]/85 px-3 py-1.5 text-[#F47442]">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {server.boostCount} {server.boostCount === 1 ? 'Boost' : 'Boosts'}
                </span>
              </span>
            )}
          </div>

          {/* Primary Join + Copy Invite Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopy}
              className="pressable inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border border-[rgba(244,241,234,0.18)] bg-[#0B0B0A]/90 px-4 text-xs font-medium text-[#F4F1EA] hover:border-[rgba(244,241,234,0.36)]"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-[#4ADE80]" aria-hidden="true" />
              ) : (
                <Copy className="h-3.5 w-3.5 text-[#A5A196]" aria-hidden="true" />
              )}
              <span>{copied ? 'Invite Copied' : 'Copy Link'}</span>
            </button>

            <a
              href={server.inviteUrl}
              target="_blank"
              rel="noreferrer"
              onClick={() => playClick()}
              className="pressable inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#EB5E28] px-5 text-sm font-semibold text-[#0B0B0A] hover:bg-[#F47442]"
            >
              <DiscordMark className="h-4 w-4" />
              <span>Join Discord Server</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
