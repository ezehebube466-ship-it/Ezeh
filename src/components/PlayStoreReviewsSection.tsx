import { FormEvent, useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  MessageSquare,
  ShieldCheck,
  Smartphone,
  Star,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { getStoredViewerName, getVisitorId, setStoredViewerName } from '../utils/activityTracker';

export interface AppReview {
  id: string;
  author: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface AppReviewsResponse {
  averageRating: number;
  totalCount: number;
  breakdown: Record<'5' | '4' | '3' | '2' | '1', number>;
  reviews: AppReview[];
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return '';
  }
}

interface PlayStoreReviewsSectionProps {
  onReviewSubmitted?: () => void;
}

export function PlayStoreReviewsSection({ onReviewSubmitted }: PlayStoreReviewsSectionProps) {
  const [data, setData] = useState<AppReviewsResponse>({
    averageRating: 0,
    totalCount: 0,
    breakdown: { '5': 0, '4': 0, '3': 0, '2': 0, '1': 0 },
    reviews: [],
  });
  const [loading, setLoading] = useState(true);
  const [author, setAuthor] = useState(() => getStoredViewerName());
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedNote, setSubmittedNote] = useState<string | null>(null);

  const [showPublishTools, setShowPublishTools] = useState(false);
  const [twaPackageName, setTwaPackageName] = useState('com.myreel.app');
  const [twaSha256, setTwaSha256] = useState('');
  const [twaConfigured, setTwaConfigured] = useState(false);
  const [twaSaving, setTwaSaving] = useState(false);
  const [twaStatusMsg, setTwaStatusMsg] = useState<string | null>(null);
  const [twaError, setTwaError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch('/api/community/app-reviews');
        if (!res.ok) return;
        const json = (await res.json()) as AppReviewsResponse;
        if (!cancelled) {
          setData(json);
        }
      } catch {
        // ignore transient network errors
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    load();
    fetch('/api/play-store/twa-config')
      .then((r) => (r.ok ? r.json() : null))
      .then((twa: { configured?: boolean; packageName?: string; sha256Cert?: string } | null) => {
        if (!cancelled && twa) {
          setTwaConfigured(Boolean(twa.configured));
          if (twa.packageName) setTwaPackageName(twa.packageName);
          if (twa.sha256Cert) setTwaSha256(twa.sha256Cert);
        }
      })
      .catch(() => {
        // ignore transient error
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmittedNote(null);

    if (!author.trim()) {
      setError('Please enter your display name.');
      return;
    }
    if (!comment.trim()) {
      setError('Please write a short review before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      const cleanAuthor = author.trim();
      setStoredViewerName(cleanAuthor);
      const res = await fetch('/api/community/app-reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          author: cleanAuthor,
          rating,
          comment: comment.trim(),
          visitorId: getVisitorId(),
        }),
      });
      const json = (await res.json()) as AppReviewsResponse & { error?: string };
      if (!res.ok) {
        setError(json.error || 'Unable to submit your review.');
        return;
      }
      setData({
        averageRating: json.averageRating,
        totalCount: json.totalCount,
        breakdown: json.breakdown,
        reviews: json.reviews,
      });
      setAuthor('');
      setComment('');
      setRating(5);
      setSubmittedNote('Your app rating and review have been posted.');
      onReviewSubmitted?.();
    } catch {
      setError('Network error while posting review.');
    } finally {
      setSubmitting(false);
    }
  };

  const displayStar = hoverRating ?? rating;
  const originUrl = typeof window !== 'undefined' ? window.location.origin : '';
  const manifestUrl = `${originUrl}/manifest.webmanifest`;
  const bubblewrapCmd = `npx @bubblewrap/cli init --manifest ${manifestUrl} && npx @bubblewrap/cli build`;

  const handleCopyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSaveTwa = async (e: FormEvent) => {
    e.preventDefault();
    setTwaError(null);
    setTwaStatusMsg(null);
    setTwaSaving(true);
    try {
      const res = await fetch('/api/play-store/twa-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          packageName: twaPackageName.trim(),
          sha256Cert: twaSha256.trim(),
        }),
      });
      const json = (await res.json()) as { configured?: boolean; error?: string };
      if (!res.ok) {
        setTwaError(json.error || 'Could not save Digital Asset Links.');
        return;
      }
      setTwaConfigured(Boolean(json.configured));
      setTwaStatusMsg('Saved to /.well-known/assetlinks.json for Google Play Store verification.');
    } catch {
      setTwaError('Network error while saving Asset Links.');
    } finally {
      setTwaSaving(false);
    }
  };

  return (
    <section id="play-store" className="border-t border-white/10 py-16">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#F2B705]">
            Google Play Store Listing &amp; App Reviews
          </p>
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#F4F4F5] sm:text-3xl">
            Install MyReel &amp; Rate This App
          </h2>
        </div>
        <p className="text-sm text-zinc-400">
          Install as a standalone Android or Desktop PWA and share your rating with viewers.
        </p>
      </div>

      {/* Play Store App Header Card */}
      <div className="mt-8 rounded-2xl border border-white/10 bg-[#131317] p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-5">
            <img
              src="/icon.svg"
              alt="MyReel App Icon"
              className="h-20 w-20 shrink-0 rounded-2xl border border-white/15 bg-[#09090B] shadow-lg"
            />
            <div>
              <h3 className="font-display text-2xl font-bold text-[#F4F4F5]">MyReel</h3>
              <p className="mt-1 text-xs font-medium text-[#F2B705]">
                MyReel Cinema Studio · Entertainment
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-zinc-300 tabular-nums">
                <span className="inline-flex items-center gap-1 font-semibold text-white">
                  <span>{data.totalCount > 0 ? data.averageRating.toFixed(1) : 'New'}</span>
                  <Star className="h-3.5 w-3.5 fill-[#F2B705] text-[#F2B705]" />
                </span>
                <span aria-hidden="true" className="text-zinc-600">
                  ·
                </span>
                <span>{data.totalCount} {data.totalCount === 1 ? 'review' : 'reviews'}</span>
                <span aria-hidden="true" className="text-zinc-600">
                  ·
                </span>
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Everyone (4+)</span>
                </span>
                <span aria-hidden="true" className="text-zinc-600">
                  ·
                </span>
                <span className="inline-flex items-center gap-1">
                  <Smartphone className="h-3.5 w-3.5 text-zinc-400" />
                  <span>Play Store PWA Ready</span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <PWAInstallButton variant="primary" />
            <button
              type="button"
              onClick={() => setShowPublishTools((prev) => !prev)}
              className="rounded-xl border border-white/15 bg-[#09090B] px-4 py-2.5 text-xs font-semibold text-zinc-200 transition-colors hover:border-[#F2B705]/50 hover:text-white whitespace-nowrap shrink-0"
            >
              {showPublishTools ? 'Hide Play Store Setup' : 'Play Store Publishing Setup'}
            </button>
          </div>
        </div>

        {showPublishTools && (
          <div className="mt-6 rounded-xl border border-[#F2B705]/25 bg-[#09090B]/90 p-5">
            <div className="flex flex-col gap-3 border-b border-white/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h4 className="font-display text-base font-semibold text-[#F4F4F5]">
                  Google Play Store Android Bundle (TWA) Readiness
                </h4>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Your web app is packaged for Trusted Web Activity (TWA). Generate a signed
                  Android App Bundle (.aab) using Bubblewrap or PWABuilder, then upload it to
                  Google Play Console.
                </p>
              </div>
              <span className="font-mono text-xs text-[#F2B705] shrink-0">
                {twaConfigured ? 'Asset Links Configured' : 'Needs Play Signing SHA-256'}
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: 'Web App Manifest', detail: '/manifest.webmanifest' },
                { label: 'Service Worker Cache', detail: 'Offline + Auto-update' },
                { label: 'Adaptive Icons', detail: '192px & 512px Maskable' },
                {
                  label: 'Digital Asset Links',
                  detail: twaConfigured ? 'Verified /.well-known/assetlinks.json' : 'Endpoint ready',
                },
              ].map((check) => (
                <div
                  key={check.label}
                  className="flex items-start gap-2.5 rounded-lg border border-white/10 bg-[#131317] p-3"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#F4F4F5]">{check.label}</p>
                    <p className="mt-0.5 truncate font-mono text-[11px] text-zinc-400">
                      {check.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 grid gap-5 lg:grid-cols-12">
              <div className="space-y-3 lg:col-span-6">
                <p className="text-xs font-semibold text-[#F4F4F5]">
                  Step 1 — Build Android App Bundle (.aab)
                </p>
                <div className="rounded-lg border border-white/10 bg-[#131317] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-zinc-400">Manifest URL (for PWABuilder)</span>
                    <button
                      type="button"
                      onClick={() => handleCopyText('manifest', manifestUrl)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#F2B705] hover:underline"
                    >
                      {copiedKey === 'manifest' ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>{copiedKey === 'manifest' ? 'Copied' : 'Copy URL'}</span>
                    </button>
                  </div>
                  <p className="mt-1 truncate font-mono text-xs text-zinc-200">{manifestUrl}</p>
                </div>

                <div className="rounded-lg border border-white/10 bg-[#131317] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-zinc-400">
                      Bubblewrap CLI (generates Play Store .aab)
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyText('cmd', bubblewrapCmd)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#F2B705] hover:underline"
                    >
                      {copiedKey === 'cmd' ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>{copiedKey === 'cmd' ? 'Copied' : 'Copy Command'}</span>
                    </button>
                  </div>
                  <p className="mt-1 break-all font-mono text-[11px] text-zinc-200">
                    {bubblewrapCmd}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveTwa} className="space-y-3 lg:col-span-6">
                <p className="text-xs font-semibold text-[#F4F4F5]">
                  Step 2 — Bind Google Play Console Key (Digital Asset Links)
                </p>
                <input
                  type="text"
                  value={twaPackageName}
                  onChange={(e) => setTwaPackageName(e.target.value)}
                  placeholder="Android Package ID (e.g. com.myreel.app)"
                  className="w-full rounded-lg border border-white/10 bg-[#131317] px-3 py-2 font-mono text-xs text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
                />
                <input
                  type="text"
                  value={twaSha256}
                  onChange={(e) => setTwaSha256(e.target.value)}
                  placeholder="Play App Signing SHA-256 (AA:BB:CC:...)"
                  className="w-full rounded-lg border border-white/10 bg-[#131317] px-3 py-2 font-mono text-xs text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
                />
                {twaError && <p className="text-xs text-rose-400">{twaError}</p>}
                {twaStatusMsg && <p className="text-xs text-emerald-400">{twaStatusMsg}</p>}
                <div className="flex items-center justify-between gap-3">
                  <a
                    href="/.well-known/assetlinks.json"
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-[11px] text-zinc-400 underline hover:text-white"
                  >
                    Inspect assetlinks.json
                  </a>
                  <button
                    type="submit"
                    disabled={twaSaving}
                    className="rounded-lg bg-[#F2B705] px-4 py-2 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531] disabled:opacity-50"
                  >
                    {twaSaving ? 'Saving...' : 'Save Asset Links'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Ratings Overview + Write Review Grid */}
        <div className="mt-8 grid gap-8 border-t border-white/10 pt-8 lg:grid-cols-12">
          {/* Rating Score & Distribution Bars */}
          <div className="lg:col-span-5">
            <h4 className="font-display text-base font-semibold text-[#F4F4F5]">
              Ratings &amp; Reviews
            </h4>
            <p className="mt-1 text-xs text-zinc-400">
              Verified community feedback stored for all MyReel visitors.
            </p>

            <div className="mt-6 flex items-center gap-6">
              <div className="text-center">
                <p className="font-display text-5xl font-bold tabular-nums text-[#F4F4F5]">
                  {data.totalCount > 0 ? data.averageRating.toFixed(1) : '—'}
                </p>
                <div className="mt-2 flex items-center justify-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`h-3.5 w-3.5 ${
                        data.totalCount > 0 && star <= Math.round(data.averageRating)
                          ? 'fill-[#F2B705] text-[#F2B705]'
                          : 'text-zinc-600'
                      }`}
                    />
                  ))}
                </div>
                <p className="mt-1.5 font-mono text-xs tabular-nums text-zinc-400">
                  {data.totalCount} total
                </p>
              </div>

              <div className="flex-1 space-y-2">
                {(['5', '4', '3', '2', '1'] as const).map((bucket) => {
                  const count = data.breakdown[bucket] ?? 0;
                  const pct = data.totalCount > 0 ? Math.round((count / data.totalCount) * 100) : 0;
                  return (
                    <div key={bucket} className="flex items-center gap-3 text-xs tabular-nums">
                      <span className="w-3 font-mono text-zinc-400">{bucket}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#09090B]">
                        <div
                          className="h-full rounded-full bg-[#F2B705] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-8 text-right font-mono text-zinc-500">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Interactive Rate App Form */}
          <form
            onSubmit={handleSubmit}
            className="rounded-xl border border-white/10 bg-[#09090B]/80 p-5 lg:col-span-7"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="font-display text-base font-semibold text-[#F4F4F5]">
                Rate MyReel
              </h4>
              <div className="flex items-center gap-1" role="radiogroup" aria-label="App star rating">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(null)}
                    aria-label={`Rate ${star} ${star === 1 ? 'star' : 'stars'}`}
                    className="rounded p-1 transition-transform hover:scale-110"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        star <= displayStar
                          ? 'fill-[#F2B705] text-[#F2B705]'
                          : 'text-zinc-600'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 font-mono text-xs tabular-nums text-zinc-400">
                  {rating}/5
                </span>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-1">
                <label htmlFor="playstore-author" className="sr-only">
                  Your Name
                </label>
                <input
                  id="playstore-author"
                  type="text"
                  maxLength={40}
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-lg border border-white/10 bg-[#131317] px-3.5 py-2.5 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="playstore-comment" className="sr-only">
                  Review comment
                </label>
                <textarea
                  id="playstore-comment"
                  rows={2}
                  maxLength={500}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Tell other viewers what you enjoy about MyReel..."
                  className="w-full rounded-lg border border-white/10 bg-[#131317] px-3.5 py-2.5 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
                />
              </div>
            </div>

            {error && <p className="mt-2 text-xs text-rose-400">{error}</p>}
            {submittedNote && <p className="mt-2 text-xs text-emerald-400">{submittedNote}</p>}

            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="text-xs text-zinc-500">
                Open a video anytime to rate &amp; comment on individual cartoons or movies.
              </span>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-[#F2B705] px-4 py-2 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531] disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                {submitting ? 'Posting...' : 'Post Review'}
              </button>
            </div>
          </form>
        </div>

        {/* Review List */}
        <div className="mt-8 border-t border-white/10 pt-6">
          {loading ? (
            <p className="text-xs text-zinc-400">Loading store reviews...</p>
          ) : data.reviews.length === 0 ? (
            <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-[#09090B]/50 p-4 text-xs text-zinc-400">
              <MessageSquare className="h-4 w-4 text-[#F2B705] shrink-0" />
              <span>No app reviews yet. Be the first viewer to rate MyReel above.</span>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {data.reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="rounded-xl border border-white/10 bg-[#09090B]/70 p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-display text-sm font-semibold text-[#F4F4F5]">
                      {rev.author}
                    </p>
                    <span className="font-mono text-[11px] text-zinc-500">
                      {formatDate(rev.createdAt)}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`h-3 w-3 ${
                          star <= rev.rating
                            ? 'fill-[#F2B705] text-[#F2B705]'
                            : 'text-zinc-700'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-300">{rev.comment}</p>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
