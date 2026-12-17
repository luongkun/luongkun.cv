import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Flame,
  Gamepad2,
  Github,
  Globe,
  Headphones,
  Monitor,
  Radio,
  Smartphone,
} from 'lucide-react';
import type { DiscordStatus, LanyardState } from '../hooks/useLanyard';
import { SITE_META } from '../data/portfolio';

interface GithubContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

interface GithubSummary {
  username: string;
  totalLastYear: number;
  currentStreak: number;
  publicRepos: number | null;
  followers: number | null;
  days: GithubContributionDay[];
}

interface LiveActivityAndGithubProps {
  lanyard: LanyardState;
}

const STATUS_STYLE: Record<DiscordStatus, { label: string; color: string }> = {
  online: { label: 'Online', color: '#23A55A' },
  idle: { label: 'Idle', color: '#F0B232' },
  dnd: { label: 'Do Not Disturb', color: '#F23F43' },
  offline: { label: 'Offline', color: '#7C786E' },
};

const HEAT_CELL_BG: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'rgba(244, 241, 234, 0.055)',
  1: 'rgba(235, 94, 40, 0.28)',
  2: 'rgba(235, 94, 40, 0.52)',
  3: 'rgba(235, 94, 40, 0.78)',
  4: '#F47442',
};

function formatClockMs(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function LiveActivityAndGithub({ lanyard }: LiveActivityAndGithubProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [activityImgErr, setActivityImgErr] = useState(false);
  const [github, setGithub] = useState<GithubSummary | null>(null);
  const [hoveredDay, setHoveredDay] = useState<GithubContributionDay | null>(null);

  useEffect(() => {
    setActivityImgErr(false);
  }, [lanyard.primaryActivity?.imageUrl]);

  // 1-second timer only when Spotify or a timestamped Rich Presence activity is running
  const needsLiveTick = Boolean(lanyard.spotify || lanyard.primaryActivity?.startMs);
  useEffect(() => {
    if (!needsLiveTick) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [needsLiveTick]);

  // Fetch cached real GitHub contributions from Cloudflare Worker (/api/github)
  useEffect(() => {
    let cancelled = false;
    fetch('/api/github')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: GithubSummary | null) => {
        if (!cancelled && data && Array.isArray(data.days)) {
          setGithub(data);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSpotlightMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  const statusMeta = STATUS_STYLE[lanyard.status];
  const spotify = lanyard.spotify;
  const activity = lanyard.primaryActivity;

  const spotifyDuration = spotify ? Math.max(1000, spotify.endMs - spotify.startMs) : 1;
  const spotifyElapsed = spotify
    ? Math.max(0, Math.min(spotifyDuration, nowMs - spotify.startMs))
    : 0;
  const spotifyRatio = spotifyElapsed / spotifyDuration;

  // Organize 140 days into 20 columns of 7 days (vertical week columns like GitHub)
  const weeks: GithubContributionDay[][] = [];
  const sourceDays =
    github?.days && github.days.length > 0
      ? github.days
      : Array.from({ length: 140 }, (_, i) => ({
          date: '',
          count: 0,
          level: 0 as const,
          _k: i,
        }));
  for (let w = 0; w < 20; w++) {
    weeks.push(sourceDays.slice(w * 7, w * 7 + 7));
  }

  return (
    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* LEFT 5 COLS: Live Discord Activity & Spotify Now Playing (Realtime via Lanyard) */}
      <div
        onPointerMove={handleSpotlightMove}
        className="spotlight-card depth-surface-card flex flex-col justify-between rounded-2xl border border-[rgba(244,241,234,0.14)] p-5 sm:p-6 lg:col-span-5"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-mono-data text-[11px] tracking-[0.1em] text-[#EB5E28] uppercase">
            {spotify ? (
              <Headphones className="h-3.5 w-3.5 text-[#23A55A]" aria-hidden="true" />
            ) : activity ? (
              <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Radio className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>
              {spotify ? 'Spotify · Live' : activity ? 'Active Presence' : 'Live Telemetry'}
            </span>
          </div>

          {/* Active Discord Platform Icons */}
          <div className="flex items-center gap-2 text-[#A5A196]" title={`Discord: ${statusMeta.label}`}>
            {lanyard.platforms.desktop && <Monitor className="h-3.5 w-3.5 text-[#F4F1EA]" aria-label="Active on Desktop" />}
            {lanyard.platforms.web && <Globe className="h-3.5 w-3.5 text-[#F4F1EA]" aria-label="Active on Web" />}
            {lanyard.platforms.mobile && <Smartphone className="h-3.5 w-3.5 text-[#F4F1EA]" aria-label="Active on Mobile" />}
            <span
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: statusMeta.color }}
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Dynamic Live Body */}
        <div className="my-5">
          {spotify ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[rgba(244,241,234,0.16)] bg-[#0B0B0A]">
                  {spotify.albumArtUrl ? (
                    <img
                      src={spotify.albumArtUrl}
                      alt={`${spotify.album || spotify.song} cover`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-[#23A55A]">
                      <Headphones className="h-6 w-6" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  {spotify.trackId ? (
                    <a
                      href={`https://open.spotify.com/track/${spotify.trackId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-display inline-flex max-w-full items-center gap-1.5 text-lg font-bold tracking-[-0.02em] text-[#F4F1EA] hover:text-[#F47442]"
                    >
                      <span className="truncate">{spotify.song}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#EB5E28]" />
                    </a>
                  ) : (
                    <p className="font-display truncate text-lg font-bold tracking-[-0.02em] text-[#F4F1EA]">
                      {spotify.song}
                    </p>
                  )}
                  <p className="truncate text-xs text-[#D4D0C5]">{spotify.artist}</p>
                  {spotify.album && (
                    <p className="truncate text-[11px] text-[#7C786E]">on {spotify.album}</p>
                  )}
                </div>
              </div>

              {/* Realtime Spotify Progress Bar */}
              <div className="space-y-1.5">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-[rgba(244,241,234,0.1)]">
                  <div
                    className="h-full origin-left rounded-full bg-gradient-to-r from-[#23A55A] to-[#4ADE80] transition-transform duration-500 linear"
                    style={{ transform: `scaleX(${spotifyRatio})` }}
                  />
                </div>
                <div className="flex items-center justify-between font-mono-data text-[10.5px] text-[#A5A196]">
                  <span>{formatClockMs(spotifyElapsed)}</span>
                  <span>{formatClockMs(spotifyDuration)}</span>
                </div>
              </div>
            </div>
          ) : activity ? (
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[rgba(244,241,234,0.16)] bg-[#0B0B0A]">
                {activity.imageUrl && !activityImgErr ? (
                  <img
                    src={activity.imageUrl}
                    alt={activity.imageTooltip || activity.name}
                    onError={() => setActivityImgErr(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Gamepad2 className="h-6 w-6 text-[#EB5E28]" aria-hidden="true" />
                )}
              </div>

              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="font-display truncate text-lg font-bold tracking-[-0.02em] text-[#F4F1EA]">
                  {activity.name}
                </p>
                {activity.details && (
                  <p className="truncate text-xs text-[#D4D0C5]">{activity.details}</p>
                )}
                {activity.state && (
                  <p className="truncate text-xs text-[#A5A196]">{activity.state}</p>
                )}
                {activity.startMs && (
                  <p className="font-mono-data pt-0.5 text-[11px] text-[#EB5E28]">
                    {formatClockMs(nowMs - activity.startMs)} elapsed
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: statusMeta.color }}
                  aria-hidden="true"
                />
                <p className="font-display text-lg font-semibold text-[#F4F1EA]">
                  {lanyard.connected ? `Discord · ${statusMeta.label}` : 'Connecting to Lanyard…'}
                </p>
              </div>
              <p className="text-xs leading-relaxed text-[#A5A196]">
                {lanyard.customStatus
                  ? `“${lanyard.customStatus}”`
                  : 'Realtime WebSocket synced to Discord — automatically switches to live Spotify tracks, VS Code sessions, or active games the moment they launch.'}
              </p>
            </div>
          )}
        </div>

        {/* Bottom Realtime Footnote */}
        <div className="flex items-center justify-between border-t border-[rgba(244,241,234,0.09)] pt-3 font-mono-data text-[10.5px] text-[#7C786E]">
          <span>Lanyard WS · {lanyard.username ? `@${lanyard.username}` : 'Syncing'}</span>
          <span className="text-[#A5A196]">
            {lanyard.connected ? 'LIVE SYNC' : 'STANDBY'}
          </span>
        </div>
      </div>

      {/* RIGHT 7 COLS: Live GitHub Contributions Heatmap (Edge-Cached via Cloudflare Worker) */}
      <div
        onPointerMove={handleSpotlightMove}
        className="spotlight-card depth-surface flex flex-col justify-between rounded-2xl border border-[rgba(244,241,234,0.14)] p-5 sm:p-6 lg:col-span-7"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Github className="h-4 w-4 text-[#EB5E28]" aria-hidden="true" />
            <a
              href={SITE_META.github}
              target="_blank"
              rel="noreferrer"
              className="editorial-link font-mono-data text-xs font-medium text-[#F4F1EA] hover:text-[#F47442]"
            >
              <span>github.com/{github?.username || 'luongkun'}</span>
              <ArrowUpRight className="ml-1 h-3.5 w-3.5 text-[#EB5E28]" aria-hidden="true" />
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono-data text-[11px]">
            <span className="text-[#F4F1EA]">
              <strong className="font-semibold text-[#EB5E28]">
                {github ? github.totalLastYear.toLocaleString() : '—'}
              </strong>{' '}
              commits / yr
            </span>
            {github?.publicRepos !== null && github?.publicRepos !== undefined && (
              <span className="text-[#A5A196]">{github.publicRepos} repos</span>
            )}
            {github && github.currentStreak > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-[rgba(235,94,40,0.35)] bg-[#EB5E28]/14 px-2 py-0.5 text-[10px] text-[#F47442]">
                <Flame className="h-3 w-3" aria-hidden="true" />
                <span>{github.currentStreak}d streak</span>
              </span>
            )}
          </div>
        </div>

        {/* 20-Week x 7-Day Responsive Obsidian-Vermilion Contribution Heatmap */}
        <div
          className="my-5 grid grid-cols-20 gap-[3px] sm:gap-1"
          role="img"
          aria-label={`GitHub contribution heatmap for luongkun showing ${github?.totalLastYear ?? 0} contributions in the last year`}
          onPointerLeave={() => setHoveredDay(null)}
        >
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="grid grid-rows-7 gap-[3px] sm:gap-1">
              {week.map((day, dIdx) => (
                <div
                  key={day.date || `${wIdx}-${dIdx}`}
                  onPointerEnter={() => {
                    if (day.date) setHoveredDay(day);
                  }}
                  title={day.date ? `${day.date}: ${day.count} contribution${day.count === 1 ? '' : 's'}` : undefined}
                  className="aspect-square w-full rounded-[3px] border border-[rgba(244,241,234,0.04)] transition-transform duration-150 hover:scale-125 hover:border-[#F4F1EA]/50"
                  style={{ backgroundColor: HEAT_CELL_BG[day.level] }}
                />
              ))}
            </div>
          ))}
        </div>

        {/* Bottom Legend + Interactive Hovered Day Readout */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[rgba(244,241,234,0.09)] pt-3 font-mono-data text-[10.5px] text-[#A5A196]">
          <span className="truncate">
            {hoveredDay
              ? `${hoveredDay.date} · ${hoveredDay.count} contribution${hoveredDay.count === 1 ? '' : 's'}`
              : 'Last 20 weeks · Edge-cached live feed'}
          </span>

          <div className="flex shrink-0 items-center gap-1.5 text-[10px] text-[#7C786E]">
            <span>Less</span>
            {([0, 1, 2, 3, 4] as const).map((lvl) => (
              <span
                key={lvl}
                className="h-2.5 w-2.5 rounded-[2px]"
                style={{ backgroundColor: HEAT_CELL_BG[lvl] }}
                aria-hidden="true"
              />
            ))}
            <span>More</span>
          </div>
        </div>
      </div>
    </div>
  );
}
