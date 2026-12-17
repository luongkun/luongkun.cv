import { EmailMessage } from 'cloudflare:email';

export interface Env {
  STATS_KV: KVNamespace;
  CONTACT_EMAIL: SendEmail;
}

const CONTACT_FROM = 'hello@luongkun.cv';
const CONTACT_TO = 'lucifermeta0210@gmail.com';
const GITHUB_USERNAME = 'luongkun';

const KEY_VIEWS = 'counter:views';
const KEY_RESPECTS = 'counter:respects';
const KEY_GITHUB_CACHE = `cache:github:${GITHUB_USERNAME}`;

interface GithubContributionDay {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
}

interface GithubSummaryPayload {
  username: string;
  totalLastYear: number;
  currentStreak: number;
  publicRepos: number | null;
  followers: number | null;
  days: GithubContributionDay[];
  updatedAt: string;
}

function jsonResponse(data: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

function escapeHtml(input: string): string {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function sanitizeHeaderValue(input: string): string {
  return input.replace(/[\r\n]+/g, ' ').trim();
}

function toBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function wrapBase64(b64: string): string {
  const lines: string[] = [];
  for (let i = 0; i < b64.length; i += 76) {
    lines.push(b64.slice(i, i + 76));
  }
  return lines.join('\r\n');
}

function encodeRfc2047(text: string): string {
  return `=?UTF-8?B?${toBase64Utf8(text)}?=`;
}

function buildRawMimeEmail(opts: {
  fromName: string;
  fromAddr: string;
  toAddr: string;
  replyTo: string;
  subject: string;
  plainText: string;
  htmlText: string;
}): string {
  const id = crypto.randomUUID();
  const boundary = `----=_luongkun_${id.replaceAll('-', '')}`;
  const dateHeader = new Date().toUTCString();

  const headers = [
    `From: ${encodeRfc2047(opts.fromName)} <${opts.fromAddr}>`,
    `To: <${opts.toAddr}>`,
    `Reply-To: <${opts.replyTo}>`,
    `Subject: ${encodeRfc2047(opts.subject)}`,
    `Date: ${dateHeader}`,
    `Message-ID: <${id}@luongkun.cv>`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ];

  const plainPart = [
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    wrapBase64(toBase64Utf8(opts.plainText)),
  ].join('\r\n');

  const htmlPart = [
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    wrapBase64(toBase64Utf8(opts.htmlText)),
  ].join('\r\n');

  return `${headers.join('\r\n')}\r\n\r\n${plainPart}\r\n${htmlPart}\r\n--${boundary}--\r\n`;
}

async function readCounters(kv: KVNamespace): Promise<{ views: number; respects: number }> {
  const [rawViews, rawRespects] = await Promise.all([kv.get(KEY_VIEWS), kv.get(KEY_RESPECTS)]);
  const views = Math.max(0, Number.parseInt(rawViews || '0', 10) || 0);
  const respects = Math.max(0, Number.parseInt(rawRespects || '0', 10) || 0);
  return { views, respects };
}

function computeStreak(days: GithubContributionDay[]): number {
  if (!days.length) return 0;
  let streak = 0;
  let idx = days.length - 1;
  if (days[idx].count === 0 && idx > 0 && days[idx - 1].count > 0) {
    idx -= 1;
  }
  while (idx >= 0 && days[idx].count > 0) {
    streak += 1;
    idx -= 1;
  }
  return streak;
}

async function fetchGithubSummary(kv: KVNamespace): Promise<GithubSummaryPayload> {
  const cached = await kv.get(KEY_GITHUB_CACHE, 'json');
  if (cached && typeof cached === 'object' && 'days' in cached) {
    return cached as GithubSummaryPayload;
  }

  let totalLastYear = 0;
  let days: GithubContributionDay[] = [];
  let publicRepos: number | null = null;
  let followers: number | null = null;

  const [contribRes, profileRes] = await Promise.allSettled([
    fetch(`https://github-contributions-api.jogruber.de/v4/${GITHUB_USERNAME}?y=last`, {
      headers: { Accept: 'application/json', 'User-Agent': 'luongkun.cv-worker/1.0' },
    }),
    fetch(`https://api.github.com/users/${GITHUB_USERNAME}`, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'luongkun.cv-worker/1.0' },
    }),
  ]);

  if (contribRes.status === 'fulfilled' && contribRes.value.ok) {
    const body = (await contribRes.value.json()) as {
      total?: { lastYear?: number };
      contributions?: Array<{ date: string; count: number; level: number }>;
    };
    totalLastYear = body.total?.lastYear ?? 0;
    const rawDays = Array.isArray(body.contributions) ? body.contributions : [];
    days = rawDays.slice(-140).map((d) => ({
      date: d.date,
      count: Number(d.count) || 0,
      level: Math.max(0, Math.min(4, Number(d.level) || 0)) as 0 | 1 | 2 | 3 | 4,
    }));
  }

  if (profileRes.status === 'fulfilled' && profileRes.value.ok) {
    const user = (await profileRes.value.json()) as {
      public_repos?: number;
      followers?: number;
    };
    if (typeof user.public_repos === 'number') publicRepos = user.public_repos;
    if (typeof user.followers === 'number') followers = user.followers;
  }

  const payload: GithubSummaryPayload = {
    username: GITHUB_USERNAME,
    totalLastYear,
    currentStreak: computeStreak(days),
    publicRepos,
    followers,
    days,
    updatedAt: new Date().toISOString(),
  };

  if (days.length > 0) {
    await kv.put(KEY_GITHUB_CACHE, JSON.stringify(payload), { expirationTtl: 1800 });
  }

  return payload;
}

async function handleContact(request: Request, env: Env): Promise<Response> {
  try {
    let body: { name?: unknown; email?: unknown; message?: unknown; website?: unknown };
    try {
      body = (await request.json()) as typeof body;
    } catch {
      return jsonResponse({ ok: false, error: 'Invalid JSON request payload.' }, 400);
    }

    // Silent honeypot trap for automated spam bots
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      return jsonResponse({ ok: true, delivered: true });
    }

    const name = typeof body.name === 'string' ? sanitizeHeaderValue(body.name) : '';
    const email = typeof body.email === 'string' ? sanitizeHeaderValue(body.email) : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (name.length < 1 || name.length > 120) {
      return jsonResponse(
        { ok: false, error: 'Please share your name or team (1–120 characters).' },
        400
      );
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
      return jsonResponse({ ok: false, error: 'Please enter a valid email address.' }, 400);
    }
    if (message.length < 10 || message.length > 3500) {
      return jsonResponse(
        { ok: false, error: 'Message should be between 10 and 3,500 characters.' },
        400
      );
    }

    const clientIp =
      request.headers.get('CF-Connecting-IP') ||
      request.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ||
      'unknown';
    const rlKey = `rl:contact:${clientIp}`;
    const currentAttempts = Number.parseInt((await env.STATS_KV.get(rlKey)) || '0', 10) || 0;
    if (currentAttempts >= 5) {
      return jsonResponse(
        {
          ok: false,
          error:
            'Too many briefs sent recently. Please wait 15 minutes or email hello@luongkun.cv directly.',
        },
        429
      );
    }

    const country = (request.cf?.country as string | undefined) || 'Unknown';
    const hcmcTime = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Ho_Chi_Minh',
      dateStyle: 'medium',
      timeStyle: 'medium',
    }).format(new Date());

    const plainBody = [
      'New project brief submitted on https://luongkun.cv/',
      '------------------------------------------------------------',
      `From:    ${name}`,
      `Email:   ${email}`,
      `Country: ${country}`,
      `Time:    ${hcmcTime} (UTC+7)`,
      '------------------------------------------------------------',
      '',
      message,
      '',
      'Reply directly to this email to answer the sender.',
    ].join('\n');

    const htmlBody = `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#0B0B0A;color:#F4F1EA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    <div style="max-width:600px;margin:0 auto;border:1px solid rgba(244,241,234,0.14);border-radius:14px;background:#131311;padding:28px;">
      <p style="margin:0 0 8px;font-size:11px;letter-spacing:0.12em;text-transform:uppercase;color:#EB5E28;font-family:monospace;">
        LUONGKUN.CV · NEW PROJECT BRIEF
      </p>
      <h1 style="margin:0 0 20px;font-size:22px;line-height:1.25;color:#F4F1EA;">
        Message from ${escapeHtml(name)}
      </h1>
      <table style="width:100%;border-collapse:collapse;margin-bottom:20px;font-size:13px;border-top:1px solid rgba(244,241,234,0.1);border-bottom:1px solid rgba(244,241,234,0.1);">
        <tr>
          <td style="padding:10px 0;color:#A5A196;width:96px;font-family:monospace;">Sender</td>
          <td style="padding:10px 0;color:#F4F1EA;font-weight:600;">${escapeHtml(name)}</td>
        </tr>
        <tr>
          <td style="padding:10px 0;color:#A5A196;font-family:monospace;">Reply-To</td>
          <td style="padding:10px 0;"><a href="mailto:${escapeHtml(email)}" style="color:#F47442;text-decoration:none;">${escapeHtml(email)}</a></td>
        </tr>
        <tr>
          <td style="padding:10px 0;color:#A5A196;font-family:monospace;">Metadata</td>
          <td style="padding:10px 0;color:#A5A196;">${escapeHtml(hcmcTime)} (UTC+7) · ${escapeHtml(country)}</td>
        </tr>
      </table>
      <div style="background:#0B0B0A;border:1px solid rgba(244,241,234,0.1);border-radius:10px;padding:18px;font-size:14px;line-height:1.65;color:#E7E4DC;white-space:pre-wrap;">${escapeHtml(message)}</div>
      <p style="margin:20px 0 0;font-size:12px;color:#7C786E;">
        Delivered natively via Cloudflare Email Routing · Hit Reply in Gmail to respond directly to ${escapeHtml(email)}.
      </p>
    </div>
  </body>
</html>`;

    const rawMime = buildRawMimeEmail({
      fromName: 'luongkun.cv Contact',
      fromAddr: CONTACT_FROM,
      toAddr: CONTACT_TO,
      replyTo: email,
      subject: `[luongkun.cv] New Brief from ${name}`,
      plainText: plainBody,
      htmlText: htmlBody,
    });

    const emailMessage = new EmailMessage(CONTACT_FROM, CONTACT_TO, rawMime);
    await env.CONTACT_EMAIL.send(emailMessage);
    await env.STATS_KV.put(rlKey, String(currentAttempts + 1), { expirationTtl: 900 });

    console.log(
      JSON.stringify({
        event: 'contact_email_sent',
        country,
        senderDomain: email.split('@')[1] || 'unknown',
      })
    );

    return jsonResponse({ ok: true, delivered: true });
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    console.error(JSON.stringify({ event: 'contact_email_failed', error: errMsg }));
    return jsonResponse(
      {
        ok: false,
        error: 'Unable to send right now. Please email hello@luongkun.cv directly.',
      },
      502
    );
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const { pathname } = url;

    // 1. Live Global Views & Respects Stats (Cloudflare KV)
    if (pathname === '/api/stats' && request.method === 'GET') {
      const stats = await readCounters(env.STATS_KV);
      return jsonResponse(stats);
    }

    if (pathname === '/api/stats/view' && request.method === 'POST') {
      const stats = await readCounters(env.STATS_KV);
      const nextViews = stats.views + 1;
      await env.STATS_KV.put(KEY_VIEWS, String(nextViews));
      return jsonResponse({ views: nextViews, respects: stats.respects });
    }

    if (pathname === '/api/stats/respect' && request.method === 'POST') {
      let delta = 1;
      try {
        const body = (await request.json()) as { delta?: unknown };
        if (typeof body.delta === 'number' && Number.isFinite(body.delta)) {
          delta = Math.max(1, Math.min(5, Math.round(body.delta)));
        }
      } catch {
        // Default delta = 1 when empty body
      }
      const stats = await readCounters(env.STATS_KV);
      const nextRespects = stats.respects + delta;
      await env.STATS_KV.put(KEY_RESPECTS, String(nextRespects));
      return jsonResponse({ views: stats.views, respects: nextRespects });
    }

    // 2. Cached Live GitHub Contributions Heatmap & Repo Summary
    if (pathname === '/api/github' && request.method === 'GET') {
      try {
        const summary = await fetchGithubSummary(env.STATS_KV);
        return jsonResponse(summary, 200, {
          'Cache-Control': 'public, max-age=300',
        });
      } catch (err) {
        console.error(
          JSON.stringify({
            event: 'github_fetch_failed',
            error: err instanceof Error ? err.message : 'unknown',
          })
        );
        return jsonResponse(
          {
            username: GITHUB_USERNAME,
            totalLastYear: 0,
            currentStreak: 0,
            publicRepos: null,
            followers: null,
            days: [],
            updatedAt: new Date().toISOString(),
          },
          200
        );
      }
    }

    // 3. Direct Contact Brief Email Forwarder -> lucifermeta0210@gmail.com
    if (pathname === '/api/contact' && request.method === 'POST') {
      return handleContact(request, env);
    }

    return jsonResponse({ error: 'API route not found' }, 404);
  },
};
