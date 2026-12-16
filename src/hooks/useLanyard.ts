import { useEffect, useState } from 'react';

export type DiscordStatus = 'online' | 'idle' | 'dnd' | 'offline';

interface LanyardActivity {
  name: string;
  type: number;
  state?: string;
  details?: string;
}

interface LanyardSpotify {
  song: string;
  artist: string;
  album_art_url?: string;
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
  activities: LanyardActivity[];
  listening_to_spotify: boolean;
  spotify: LanyardSpotify | null;
}

export interface LanyardState {
  connected: boolean;
  avatarUrl: string | null;
  decorationUrl: string | null;
  username: string | null;
  displayName: string | null;
  status: DiscordStatus;
  activityText: string | null;
}

const INITIAL_STATE: LanyardState = {
  connected: false,
  avatarUrl: null,
  decorationUrl: null,
  username: null,
  displayName: null,
  status: 'offline',
  activityText: null,
};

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

  let activityText: string | null = null;
  if (data.listening_to_spotify && data.spotify) {
    activityText = `Listening · ${data.spotify.song}`;
  } else if (data.activities?.length) {
    // Prefer rich game/IDE activity (type 0) or custom status (type 4)
    const primary =
      data.activities.find((a) => a.type === 0) ||
      data.activities.find((a) => a.type === 4 && a.state);
    if (primary) {
      activityText =
        primary.type === 4
          ? primary.state || null
          : primary.details
            ? `${primary.name} · ${primary.details}`
            : `Playing ${primary.name}`;
    }
  }

  return {
    connected: true,
    avatarUrl,
    decorationUrl,
    username: user?.username ?? null,
    displayName: user?.global_name || user?.display_name || user?.username || null,
    status: data.discord_status || 'offline',
    activityText,
  };
}

/**
 * Subscribes to Lanyard REST + WebSocket (wss://api.lanyard.rest/socket)
 * for instant realtime Discord avatar, avatar decoration, status, and activity updates.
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

    // 1. Fast initial REST hydrate so the avatar paints immediately
    fetch(`https://api.lanyard.rest/v1/users/${discordId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { success?: boolean; data?: LanyardPayload } | null) => {
        if (!closed && json?.success && json.data) {
          setState(parseLanyardData(json.data));
        }
      })
      .catch(() => {
        // Silent fallback: WebSocket will retry or static fallback stays visible
      });

    // 2. Persistent Lanyard WebSocket for realtime avatar & presence sync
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
            // Subscribe to this Discord user ID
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
          // Ignore malformed frames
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
