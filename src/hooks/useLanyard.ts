import { useEffect, useState } from 'react';

export type DiscordStatus = 'online' | 'idle' | 'dnd' | 'offline';

interface RawLanyardActivity {
  name: string;
  type: number;
  application_id?: string;
  state?: string;
  details?: string;
  timestamps?: {
    start?: number;
    end?: number;
  };
  assets?: {
    large_image?: string;
    large_text?: string;
    small_image?: string;
    small_text?: string;
  };
  emoji?: {
    name?: string;
  };
}

interface RawLanyardSpotify {
  track_id?: string | null;
  song: string;
  artist: string;
  album?: string;
  album_art_url?: string | null;
  timestamps?: {
    start: number;
    end: number;
  };
}

interface LanyardDiscordUser {
  id: string;
  username: string;
  global_name?: string | null;
  display_name?: string | null;
  avatar: string | null;
  avatar_decoration_data?: {
    asset: string;
  } | null;
}

interface LanyardPayload {
  discord_user: LanyardDiscordUser;
  discord_status: DiscordStatus;
  activities: RawLanyardActivity[];
  listening_to_spotify: boolean;
  spotify: RawLanyardSpotify | null;
  active_on_discord_desktop?: boolean;
  active_on_discord_web?: boolean;
  active_on_discord_mobile?: boolean;
}

export interface LiveSpotifyTrack {
  trackId: string | null;
  song: string;
  artist: string;
  album: string;
  albumArtUrl: string | null;
  startMs: number;
  endMs: number;
}

export interface LiveRichActivity {
  name: string;
  type: number;
  details: string | null;
  state: string | null;
  startMs: number | null;
  imageUrl: string | null;
  imageTooltip: string | null;
}

export interface LanyardState {
  connected: boolean;
  avatarUrl: string | null;
  decorationUrl: string | null;
  username: string | null;
  displayName: string | null;
  status: DiscordStatus;
  activityText: string | null;
  customStatus: string | null;
  spotify: LiveSpotifyTrack | null;
  primaryActivity: LiveRichActivity | null;
  platforms: {
    desktop: boolean;
    web: boolean;
    mobile: boolean;
  };
}

const INITIAL_STATE: LanyardState = {
  connected: false,
  avatarUrl: null,
  decorationUrl: null,
  username: null,
  displayName: null,
  status: 'offline',
  activityText: null,
  customStatus: null,
  spotify: null,
  primaryActivity: null,
  platforms: { desktop: false, web: false, mobile: false },
};

function resolveActivityImage(
  asset: string | undefined,
  applicationId: string | undefined
): string | null {
  if (!asset) return null;
  if (asset.startsWith('mp:external/')) {
    const idx = asset.indexOf('/https/');
    if (idx >= 0) return `https://${asset.slice(idx + '/https/'.length)}`;
    const idxHttp = asset.indexOf('/http/');
    if (idxHttp >= 0) return `http://${asset.slice(idxHttp + '/http/'.length)}`;
    return `https://media.discordapp.net/external/${asset.slice('mp:external/'.length)}`;
  }
  if (asset.startsWith('spotify:')) {
    return `https://i.scdn.co/image/${asset.slice('spotify:'.length)}`;
  }
  if (applicationId) {
    return `https://cdn.discordapp.com/app-assets/${applicationId}/${asset}.png?size=160`;
  }
  return null;
}

function parseLanyardData(data: LanyardPayload): LanyardState {
  const user = data.discord_user;
  let avatarUrl: string | null = null;

  if (user?.avatar) {
    const isAnimated = user.avatar.startsWith('a_');
    const ext = isAnimated ? 'gif' : 'webp';
    avatarUrl = `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${ext}?size=512`;
  } else if (user?.id) {
    const idx = Number((BigInt(user.id) >> 22n) % 6n);
    avatarUrl = `https://cdn.discordapp.com/embed/avatars/${idx}.png`;
  }

  const decorationAsset = user?.avatar_decoration_data?.asset;
  const decorationUrl = decorationAsset
    ? `https://cdn.discordapp.com/avatar-decoration-presets/${decorationAsset}.png?size=240&passthrough=true`
    : null;

  const spotify: LiveSpotifyTrack | null =
    data.listening_to_spotify && data.spotify
      ? {
          trackId: data.spotify.track_id ?? null,
          song: data.spotify.song,
          artist: data.spotify.artist,
          album: data.spotify.album || '',
          albumArtUrl: data.spotify.album_art_url ?? null,
          startMs: data.spotify.timestamps?.start ?? Date.now(),
          endMs: data.spotify.timestamps?.end ?? Date.now() + 180000,
        }
      : null;

  const activities = Array.isArray(data.activities) ? data.activities : [];
  const customAct = activities.find((a) => a.type === 4);
  const customStatus = customAct?.state?.trim() || null;

  // Prefer active app/IDE/game Rich Presence (type 0 playing, 1 streaming, 2 non-spotify listening, 3 watching)
  const richAct = activities.find(
    (a) => a.type !== 4 && !(a.type === 2 && a.name.toLowerCase() === 'spotify')
  );

  const primaryActivity: LiveRichActivity | null = richAct
    ? {
        name: richAct.name,
        type: richAct.type,
        details: richAct.details?.trim() || null,
        state: richAct.state?.trim() || null,
        startMs: richAct.timestamps?.start ?? null,
        imageUrl: resolveActivityImage(
          richAct.assets?.large_image || richAct.assets?.small_image,
          richAct.application_id
        ),
        imageTooltip: richAct.assets?.large_text || richAct.name,
      }
    : null;

  let activityText: string | null = null;
  if (spotify) {
    activityText = `Listening · ${spotify.song}`;
  } else if (primaryActivity) {
    activityText = primaryActivity.details
      ? `${primaryActivity.name} · ${primaryActivity.details}`
      : `Playing ${primaryActivity.name}`;
  } else if (customStatus) {
    activityText = customStatus;
  }

  return {
    connected: true,
    avatarUrl,
    decorationUrl,
    username: user?.username ?? null,
    displayName: user?.global_name || user?.display_name || user?.username || null,
    status: data.discord_status || 'offline',
    activityText,
    customStatus,
    spotify,
    primaryActivity,
    platforms: {
      desktop: Boolean(data.active_on_discord_desktop),
      web: Boolean(data.active_on_discord_web),
      mobile: Boolean(data.active_on_discord_mobile),
    },
  };
}

/**
 * Subscribes to Lanyard REST + WebSocket (wss://api.lanyard.rest/socket)
 * for instant realtime Discord avatar, decoration, Spotify track, rich presence, and status.
 */
export function useLanyard(discordId: string): LanyardState {
  const [state, setState] = useState<LanyardState>(INITIAL_STATE);

  useEffect(() => {
    if (!discordId) return;

    let closed = false;
    let ws: WebSocket | null = null;
    let heartbeatTimer = 0;
    let reconnectTimer = 0;
    let attempt = 0;

    fetch(`https://api.lanyard.rest/v1/users/${discordId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { success?: boolean; data?: LanyardPayload } | null) => {
        if (!closed && json?.success && json.data) {
          setState(parseLanyardData(json.data));
        }
      })
      .catch(() => {});

    const connect = () => {
      if (closed) return;
      try {
        ws = new WebSocket('wss://api.lanyard.rest/socket');
      } catch {
        return;
      }

      ws.onmessage = (event) => {
        if (closed) return;
        try {
          const msg = JSON.parse(String(event.data)) as {
            op: number;
            t?: string;
            d?: LanyardPayload & { heartbeat_interval?: number };
          };

          if (msg.op === 1 && msg.d?.heartbeat_interval) {
            attempt = 0;
            ws?.send(
              JSON.stringify({
                op: 2,
                d: { subscribe_to_id: discordId },
              })
            );

            window.clearInterval(heartbeatTimer);
            heartbeatTimer = window.setInterval(() => {
              if (ws?.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({ op: 3 }));
              }
            }, msg.d.heartbeat_interval);
          } else if (
            msg.op === 0 &&
            (msg.t === 'INIT_STATE' || msg.t === 'PRESENCE_UPDATE') &&
            msg.d?.discord_user
          ) {
            setState(parseLanyardData(msg.d));
          }
        } catch {
          // Ignore malformed socket frames
        }
      };

      ws.onclose = () => {
        window.clearInterval(heartbeatTimer);
        if (closed) return;
        attempt += 1;
        const delay = Math.min(15000, 2000 * Math.pow(1.6, attempt - 1));
        reconnectTimer = window.setTimeout(connect, delay);
      };

      ws.onerror = () => {
        ws?.close();
      };
    };

    connect();

    return () => {
      closed = true;
      window.clearInterval(heartbeatTimer);
      window.clearTimeout(reconnectTimer);
      ws?.close();
    };
  }, [discordId]);

  return state;
}
