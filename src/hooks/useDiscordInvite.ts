import { useEffect, useState } from 'react';

interface DiscordInviteApiResponse {
  code: string;
  approximate_member_count?: number;
  approximate_presence_count?: number;
  guild?: {
    id: string;
    name: string;
    description?: string | null;
    icon?: string | null;
    banner?: string | null;
    splash?: string | null;
    premium_subscription_count?: number;
    vanity_url_code?: string | null;
  };
}

export interface DiscordServerState {
  synced: boolean;
  code: string;
  inviteUrl: string;
  guildId: string | null;
  name: string;
  description: string | null;
  iconUrl: string | null;
  splashUrl: string | null;
  memberCount: number | null;
  onlineCount: number | null;
  boostCount: number;
}

function buildInitialState(code: string): DiscordServerState {
  return {
    synced: false,
    code,
    inviteUrl: `https://discord.com/invite/${code}`,
    guildId: null,
    name: 'Discord Community',
    description: null,
    iconUrl: null,
    splashUrl: null,
    memberCount: null,
    onlineCount: null,
    boostCount: 0,
  };
}

function parseInviteResponse(data: DiscordInviteApiResponse, code: string): DiscordServerState {
  const g = data.guild;
  let iconUrl: string | null = null;
  let splashUrl: string | null = null;

  if (g?.id && g.icon) {
    const ext = g.icon.startsWith('a_') ? 'gif' : 'webp';
    iconUrl = `https://cdn.discordapp.com/icons/${g.id}/${g.icon}.${ext}?size=256`;
  }

  if (g?.id && g.banner) {
    const ext = g.banner.startsWith('a_') ? 'gif' : 'webp';
    splashUrl = `https://cdn.discordapp.com/banners/${g.id}/${g.banner}.${ext}?size=1024`;
  } else if (g?.id && g.splash) {
    splashUrl = `https://cdn.discordapp.com/splashes/${g.id}/${g.splash}.jpg?size=1024`;
  }

  return {
    synced: true,
    code: data.code || code,
    inviteUrl: `https://discord.com/invite/${data.code || code}`,
    guildId: g?.id ?? null,
    name: g?.name || 'Discord Community',
    description: g?.description ?? null,
    iconUrl,
    splashUrl,
    memberCount: typeof data.approximate_member_count === 'number' ? data.approximate_member_count : null,
    onlineCount: typeof data.approximate_presence_count === 'number' ? data.approximate_presence_count : null,
    boostCount: typeof g?.premium_subscription_count === 'number' ? g.premium_subscription_count : 0,
  };
}

/**
 * Syncs live Discord server metadata (name, icon, splash/banner, online & total members, boosts)
 * directly from Discord's public Invite API and refreshes every 60s while visible.
 */
export function useDiscordInvite(inviteCode: string): DiscordServerState {
  const [state, setState] = useState<DiscordServerState>(() => buildInitialState(inviteCode));

  useEffect(() => {
    if (!inviteCode) return;
    let active = true;

    const load = () => {
      if (document.hidden) return;
      fetch(
        `https://discord.com/api/v10/invites/${encodeURIComponent(inviteCode)}?with_counts=true&with_expiration=true`
      )
        .then((res) => (res.ok ? res.json() : null))
        .then((json: DiscordInviteApiResponse | null) => {
          if (active && json?.guild) {
            setState(parseInviteResponse(json, inviteCode));
          }
        })
        .catch(() => {
          // Keep current state cleanly on transient network errors
        });
    };

    load();
    const interval = window.setInterval(load, 60_000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [inviteCode]);

  return state;
}
