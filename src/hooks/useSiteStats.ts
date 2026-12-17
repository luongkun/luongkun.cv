import { useCallback, useEffect, useRef, useState } from 'react';
import { playThock } from '../utils/sound';

const SESSION_VIEW_KEY = 'luongkun-session-viewed-v1';
const LOCAL_RESPECT_KEY = 'luongkun-user-respects-v1';
const MAX_RESPECTS_PER_USER = 10;

export interface SiteStatsState {
  views: number | null;
  respects: number | null;
  userRespects: number;
  maxUserRespects: number;
  sendRespect: () => void;
}

/**
 * Connects to Cloudflare KV-backed Worker endpoints (/api/stats, /api/stats/view, /api/stats/respect):
 * - Counts 1 real view per browser session so page refreshes do not spam KV writes.
 * - Batches rapid Respect clicks (up to 10 per visitor) with instant optimistic UI feedback.
 */
export function useSiteStats(): SiteStatsState {
  const [views, setViews] = useState<number | null>(null);
  const [respects, setRespects] = useState<number | null>(null);
  const [userRespects, setUserRespects] = useState<number>(() => {
    try {
      const raw = window.localStorage.getItem(LOCAL_RESPECT_KEY);
      return Math.max(0, Math.min(MAX_RESPECTS_PER_USER, Number.parseInt(raw || '0', 10) || 0));
    } catch {
      return 0;
    }
  });

  const pendingDeltaRef = useRef(0);
  const flushTimerRef = useRef<number>(0);

  useEffect(() => {
    let cancelled = false;
    let alreadyViewed = false;
    try {
      alreadyViewed = window.sessionStorage.getItem(SESSION_VIEW_KEY) === '1';
    } catch {
      alreadyViewed = false;
    }

    const endpoint = alreadyViewed ? '/api/stats' : '/api/stats/view';
    const method = alreadyViewed ? 'GET' : 'POST';

    fetch(endpoint, { method })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { views?: number; respects?: number } | null) => {
        if (cancelled || !data) return;
        if (typeof data.views === 'number') setViews(data.views);
        if (typeof data.respects === 'number') setRespects(data.respects);
        if (!alreadyViewed) {
          try {
            window.sessionStorage.setItem(SESSION_VIEW_KEY, '1');
          } catch {
            // Ignore private browsing storage error
          }
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      if (flushTimerRef.current) {
        window.clearTimeout(flushTimerRef.current);
      }
    };
  }, []);

  const flushRespects = useCallback(() => {
    const delta = pendingDeltaRef.current;
    if (delta <= 0) return;
    pendingDeltaRef.current = 0;

    fetch('/api/stats/respect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ delta }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { views?: number; respects?: number } | null) => {
        if (!data) return;
        if (typeof data.views === 'number') setViews(data.views);
        if (typeof data.respects === 'number') {
          setRespects((prev) => Math.max(prev ?? 0, data.respects!));
        }
      })
      .catch(() => {});
  }, []);

  const sendRespect = useCallback(() => {
    setUserRespects((prev) => {
      if (prev >= MAX_RESPECTS_PER_USER) return prev;
      const next = prev + 1;
      try {
        window.localStorage.setItem(LOCAL_RESPECT_KEY, String(next));
      } catch {
        // Ignore storage error
      }
      playThock();
      setRespects((r) => (r ?? 0) + 1);
      pendingDeltaRef.current += 1;

      if (flushTimerRef.current) {
        window.clearTimeout(flushTimerRef.current);
      }
      flushTimerRef.current = window.setTimeout(() => {
        flushRespects();
      }, 360);

      return next;
    });
  }, [flushRespects]);

  return {
    views,
    respects,
    userRespects,
    maxUserRespects: MAX_RESPECTS_PER_USER,
    sendRespect,
  };
}
