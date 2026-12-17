import { useState, type FormEvent } from 'react';
import { ArrowUpRight, CheckCircle2, Copy, Eye, Github, Heart, Linkedin, Send, Twitter } from 'lucide-react';
import { SITE_META } from '../data/portfolio';
import type { SiteStatsState } from '../hooks/useSiteStats';
import { DiscordMark } from './DiscordServerCard';

interface ContactSectionProps {
  onCopyEmail: () => void;
  onReplayIntro: () => void;
  onNotify: (title: string, description?: string) => void;
  siteStats: SiteStatsState;
}

interface FormErrors {
  name?: string;
  email?: string;
  message?: string;
}

export function ContactSection({
  onCopyEmail,
  onReplayIntro,
  onNotify,
  siteStats,
}: ContactSectionProps) {
  const [copied, setCopied] = useState(false);
  const [copyTransitioning, setCopyTransitioning] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // Invisible spam honeypot
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [deliveredNotice, setDeliveredNotice] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Blur-masked smooth crossfade for email copy feedback (Emil Kowalski recipe)
  const handleCopy = () => {
    onCopyEmail();
    setCopyTransitioning(true);
    window.setTimeout(() => {
      setCopied(true);
      setCopyTransitioning(false);
    }, 110);
    window.setTimeout(() => {
      setCopyTransitioning(true);
      window.setTimeout(() => {
        setCopied(false);
        setCopyTransitioning(false);
      }, 110);
    }, 2400);
  };

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    if (!name.trim()) next.name = 'Please share your name or team.';
    if (!email.trim()) {
      next.email = 'Please include an email so I can reply.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Enter a valid email address (for example, alex@studio.co).';
    }
    if (message.trim().length < 12) {
      next.message = 'Add a short note on scope, timeline, or what you are building.';
    }
    return next;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setDeliveredNotice(false);

    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          message: message.trim(),
          website,
        }),
      });
      const data = (await res.json().catch(() => null)) as { ok?: boolean; error?: string } | null;

      if (!res.ok || !data?.ok) {
        setSubmitError(
          data?.error || 'Could not deliver brief right now. Please email hello@luongkun.cv directly.'
        );
        return;
      }

      const senderName = name.trim();
      setName('');
      setEmail('');
      setMessage('');
      setDeliveredNotice(true);
      onNotify(
        'Brief delivered to Gmail',
        `Thanks, ${senderName}. Forwarded straight to Luong Kun’s inbox.`
      );
    } catch {
      setSubmitError('Network error while sending. Please email hello@luongkun.cv directly.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer
      id="contact"
      className="bg-gradient-to-b from-transparent via-[#0B0B0A]/35 to-[#0B0B0A]/78 pt-24 pb-12 sm:pt-32"
    >
      <div className="mx-auto max-w-[1380px] px-5 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 gap-12 border-b border-[rgba(244,241,234,0.11)] pb-20 lg:grid-cols-12 lg:gap-16">
          {/* Left 7 cols: Monumental Editorial Invite */}
          <div className="flex flex-col justify-between space-y-10 lg:col-span-7">
            <div className="space-y-6">
              <h2 className="font-display text-[clamp(2.6rem,6.4vw,5.25rem)] leading-[0.95] font-bold tracking-[-0.032em] text-[#F4F1EA]">
                Let&apos;s build something unmistakable<span className="text-[#EB5E28]">.</span>
              </h2>
              <p className="max-w-[46ch] text-base leading-[1.65] text-[#A5A196] sm:text-lg">
                Available for select product engineering engagements, founding full-stack roles,
                and interactive web launches.
              </p>
            </div>

            <div className="space-y-5">
              {/* Primary Copy Email Interactive Button with Blur-Masked Swap + SVG Draw */}
              <button
                type="button"
                onClick={handleCopy}
                className="pressable depth-surface group inline-flex min-h-[56px] cursor-pointer items-center gap-3.5 rounded-full border border-[rgba(244,241,234,0.18)] px-6 text-base font-medium text-[#F4F1EA] hover:border-[#EB5E28] hover:bg-[#1A1A17]/85 sm:text-lg"
              >
                <span
                  className={`inline-flex items-center gap-3 transition-[filter,opacity] duration-150 ${
                    copyTransitioning ? 'opacity-60 blur-[2px]' : 'opacity-100 blur-0'
                  }`}
                >
                  {copied ? (
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 18 18"
                      fill="none"
                      aria-hidden="true"
                      className="text-[#4ADE80]"
                    >
                      <path
                        d="M3.5 9.5L7.2 13.2L14.5 5.5"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="svg-draw-check"
                      />
                    </svg>
                  ) : (
                    <Copy
                      className="h-4 w-4 text-[#EB5E28] transition-transform duration-200 group-hover:scale-105"
                      aria-hidden="true"
                    />
                  )}
                  <span className="font-mono-data">
                    {copied ? 'Copied to clipboard' : SITE_META.email}
                  </span>
                </span>
              </button>

              {/* Direct Social Channels */}
              <div className="flex flex-wrap items-center gap-6 pt-2 text-sm text-[#A5A196]">
                <a
                  href={SITE_META.discordInviteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="editorial-link gap-2 text-[#F4F1EA] hover:text-[#EB5E28]"
                >
                  <DiscordMark className="h-4 w-4 text-[#EB5E28]" />
                  <span>Discord Server</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <a
                  href={SITE_META.github}
                  target="_blank"
                  rel="noreferrer"
                  className="editorial-link gap-2 hover:text-[#F4F1EA]"
                >
                  <Github className="h-4 w-4" aria-hidden="true" />
                  <span>GitHub</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <a
                  href={SITE_META.x}
                  target="_blank"
                  rel="noreferrer"
                  className="editorial-link gap-2 hover:text-[#F4F1EA]"
                >
                  <Twitter className="h-4 w-4" aria-hidden="true" />
                  <span>X / Twitter</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
                <a
                  href={SITE_META.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="editorial-link gap-2 hover:text-[#F4F1EA]"
                >
                  <Linkedin className="h-4 w-4" aria-hidden="true" />
                  <span>LinkedIn</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          {/* Right 5 cols: Accessible Direct Brief Form */}
          <form
            onSubmit={handleSubmit}
            noValidate
            className="depth-surface-card space-y-5 rounded-2xl border border-[rgba(244,241,234,0.14)] p-6 sm:p-7 lg:col-span-5"
          >
            <h3 className="font-display text-xl font-semibold text-[#F4F1EA]">Send a Brief</h3>

            {/* Invisible honeypot trap against automated spam bots */}
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden="true"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="pointer-events-none absolute -left-[9999px] h-0 w-0 opacity-0"
            />

            <div>
              <label htmlFor="contact-name" className="mb-1.5 block text-xs font-medium text-[#D4D0C5]">
                Your name
              </label>
              <input
                id="contact-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                }}
                placeholder="Minh Nguyen · Acme Studio"
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'contact-name-error' : undefined}
                className="w-full rounded-lg border border-[rgba(244,241,234,0.14)] bg-[#0B0B0A]/84 px-4 py-3 text-sm text-[#F4F1EA] placeholder:text-[#7C786E] transition-colors duration-150 focus:border-[#EB5E28] focus:outline-none"
              />
              {errors.name && (
                <p id="contact-name-error" className="mt-1.5 text-xs text-[#F87171]">
                  {errors.name}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="contact-email" className="mb-1.5 block text-xs font-medium text-[#D4D0C5]">
                Email address
              </label>
              <input
                id="contact-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                }}
                placeholder="you@company.com"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'contact-email-error' : undefined}
                className="w-full rounded-lg border border-[rgba(244,241,234,0.14)] bg-[#0B0B0A]/84 px-4 py-3 text-sm text-[#F4F1EA] placeholder:text-[#7C786E] transition-colors duration-150 focus:border-[#EB5E28] focus:outline-none"
              />
              {errors.email && (
                <p id="contact-email-error" className="mt-1.5 text-xs text-[#F87171]">
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="contact-message" className="mb-1.5 block text-xs font-medium text-[#D4D0C5]">
                Project scope &amp; timeline
              </label>
              <textarea
                id="contact-message"
                rows={4}
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
                }}
                placeholder="Tell me what you are building, key technical challenges, and ideal launch window."
                aria-invalid={Boolean(errors.message)}
                aria-describedby={errors.message ? 'contact-message-error' : undefined}
                className="w-full resize-y rounded-lg border border-[rgba(244,241,234,0.14)] bg-[#0B0B0A]/84 px-4 py-3 text-sm text-[#F4F1EA] placeholder:text-[#7C786E] transition-colors duration-150 focus:border-[#EB5E28] focus:outline-none"
              />
              {errors.message && (
                <p id="contact-message-error" className="mt-1.5 text-xs text-[#F87171]">
                  {errors.message}
                </p>
              )}
            </div>

            {submitError && (
              <p role="alert" className="rounded-lg border border-[#F87171]/35 bg-[#F87171]/10 px-3.5 py-2.5 text-xs text-[#FCA5A5]">
                {submitError}
              </p>
            )}

            {deliveredNotice && (
              <p
                role="status"
                className="flex items-center gap-2 rounded-lg border border-[#4ADE80]/35 bg-[#4ADE80]/10 px-3.5 py-2.5 text-xs text-[#86EFAC]"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Delivered straight to Luong Kun&apos;s Gmail inbox. I&apos;ll reply soon.</span>
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="pressable inline-flex min-h-[46px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#EB5E28] px-6 text-sm font-semibold text-[#0B0B0A] hover:bg-[#F47442] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{submitting ? 'Forwarding to Gmail...' : 'Send Project Brief'}</span>
            </button>
          </form>
        </div>

        {/* Bottom Colophon */}
        <div className="flex flex-col items-start justify-between gap-4 pt-8 pr-16 text-xs text-[#A5A196] sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-4">
            <p className="font-mono-data">
              © {new Date().getFullYear()} {SITE_META.name} ({SITE_META.handle}). All rights reserved.
            </p>
            <span className="inline-flex items-center gap-1.5 font-mono-data text-[#D4D0C5]">
              <Eye className="h-3.5 w-3.5 text-[#7C786E]" aria-hidden="true" />
              <span>{siteStats.views !== null ? siteStats.views.toLocaleString() : '—'}</span>
            </span>
            <button
              type="button"
              onClick={siteStats.sendRespect}
              disabled={siteStats.userRespects >= siteStats.maxUserRespects}
              className="pressable inline-flex cursor-pointer items-center gap-1.5 font-mono-data text-[#F4F1EA] hover:text-[#EB5E28] disabled:cursor-default"
              aria-label="Send respect"
            >
              <Heart
                className={`h-3.5 w-3.5 ${
                  siteStats.userRespects > 0 ? 'fill-[#EB5E28] text-[#EB5E28]' : 'text-[#EB5E28]'
                }`}
                aria-hidden="true"
              />
              <span>{siteStats.respects !== null ? siteStats.respects.toLocaleString() : '—'}</span>
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={onReplayIntro}
              className="editorial-link font-mono-data cursor-pointer text-xs text-[#F4F1EA] hover:text-[#EB5E28]"
            >
              Replay Intro Reel
            </button>
            <p className="font-mono-data">
              Cloudflare Workers · KV · Email Routing · 0.00 CLS
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
