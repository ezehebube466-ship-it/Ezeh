import { FormEvent, useEffect, useState } from 'react';
import { ArrowRight, Check, Copy, Film, Send, Share2, Star } from 'lucide-react';
import {
  CARTOON_SERIES_CATALOG,
  FEATURE_MOVIES_CATALOG,
  HERO_BACKDROP_IMAGE,
} from '../data/catalog';
import { PWAInstallButton } from './PWAInstallButton';
import { MyReelLogo } from './MyReelLogo';

interface AppWebsiteViewProps {
  onOpenApp: () => void;
}

interface LiveProofData {
  totalPeople: number;
  totalVideoPlays: number;
  averageRating: number;
  totalReviews: number;
  recentReviews: Array<{
    id: string;
    author: string;
    rating: number;
    comment: string;
    createdAt: string;
  }>;
}

export function AppWebsiteView({ onOpenApp }: AppWebsiteViewProps) {
  const [proof, setProof] = useState<LiveProofData>({
    totalPeople: 0,
    totalVideoPlays: 0,
    averageRating: 0,
    totalReviews: 0,
    recentReviews: [],
  });

  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const totalEpisodes = CARTOON_SERIES_CATALOG.reduce(
    (sum, series) =>
      sum + series.seasons.reduce((sSum, season) => sSum + season.episodes.length, 0),
    0
  );
  const vipMoviesCount = FEATURE_MOVIES_CATALOG.filter((m) => m.vip).length;

  useEffect(() => {
    let cancelled = false;
    async function loadProof() {
      try {
        const [actRes, revRes] = await Promise.all([
          fetch('/api/activity/summary'),
          fetch('/api/community/app-reviews'),
        ]);
        const actJson = actRes.ok ? await actRes.json() : null;
        const revJson = revRes.ok ? await revRes.json() : null;
        if (!cancelled) {
          setProof({
            totalPeople: actJson?.totalPeople ?? 0,
            totalVideoPlays: actJson?.totalVideoPlays ?? 0,
            averageRating: revJson?.averageRating ?? 0,
            totalReviews: revJson?.totalCount ?? 0,
            recentReviews: Array.isArray(revJson?.reviews) ? revJson.reviews.slice(0, 3) : [],
          });
        }
      } catch {
        // ignore transient errors
      }
    }
    loadProof();
    return () => {
      cancelled = true;
    };
  }, []);

  const [copiedAppLink, setCopiedAppLink] = useState(false);

  const getPublicAppUrl = () => {
    if (typeof window === 'undefined') {
      return 'https://ais-pre-la553kctr243ywbatsuw7i-491637753762.europe-west2.run.app';
    }
    if (window.location.hostname.startsWith('ais-dev-')) {
      return window.location.origin.replace('ais-dev-', 'ais-pre-');
    }
    return window.location.origin;
  };

  const handleCopyWebsiteUrl = async () => {
    try {
      const shareUrl = `${getPublicAppUrl()}/website`;
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSharePublicApp = async () => {
    const publicUrl = getPublicAppUrl();
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'MyReel — Cartoons, TV & Classic Movies',
          text: 'Watch cartoon seasons, classic movies, and search any video shown on television on MyReel.',
          url: publicUrl,
        });
        return;
      } catch {
        // fallback to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopiedAppLink(true);
      setTimeout(() => setCopiedAppLink(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleInquirySubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    if (!contactName.trim()) {
      setFormError('Please enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (!contactMessage.trim()) {
      setFormError('Please enter a short message.');
      return;
    }

    setSending(true);
    try {
      const res = await fetch('/api/website/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: contactName.trim(),
          email: contactEmail.trim(),
          message: contactMessage.trim(),
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setFormError(json.error || 'Could not send your message.');
        return;
      }
      setContactName('');
      setContactEmail('');
      setContactMessage('');
      setFormSuccess('Message sent. Thank you for reaching out about MyReel.');
    } catch {
      setFormError('Network error while sending message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div id="website-top" className="min-h-screen bg-[#09090B] text-[#F4F4F5]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#09090B]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-8 px-6 py-4">
          <a
            href="#website-top"
            aria-label="MyReel Home"
            className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#F2B705]"
          >
            <MyReelLogo size="md" />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-400">
            <a
              href="#overview"
              className="hover:text-[#F4F4F5] transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="#capabilities"
              className="hover:text-[#F4F4F5] transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#catalog-preview"
              className="hover:text-[#F4F4F5] transition-colors whitespace-nowrap shrink-0"
            >
              Catalog
            </a>
            <a
              href="#community-proof"
              className="hover:text-[#F4F4F5] transition-colors whitespace-nowrap shrink-0"
            >
              Reviews
            </a>
            <a
              href="#contact"
              className="hover:text-[#F4F4F5] transition-colors whitespace-nowrap shrink-0"
            >
              Contact
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenApp}
              className="rounded-lg bg-[#F2B705] px-4 py-2 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2B705]"
            >
              Open App
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1280px] px-6">
        {/* Hero Section */}
        <section id="overview" className="py-14 lg:py-20">
          <div className="grid items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-between lg:col-span-6">
              <div>
                <p className="text-xs font-medium tracking-wide text-[#F2B705]">
                  MyReel Streaming Platform · Web &amp; Android PWA
                </p>
                <h1
                  className="mt-4 font-display font-bold leading-[1.06] tracking-tight text-[#F4F4F5] text-balance"
                  style={{ fontSize: 'clamp(2.25rem, 4vw, 3.6rem)' }}
                >
                  Stream Classic Cartoon Seasons, Free Movies &amp; Television Videos Instantly.
                </h1>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-zinc-400">
                  Press play right away — no account sign-up needed. Enjoy animated series organized
                  by Season 1, Season 2, and Full Series watched right inside the app, curated VIP
                  feature movies, viewer video uploads, monthly editions, and fun arcade games.
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onOpenApp}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-6 py-3 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531] whitespace-nowrap shrink-0"
                >
                  <span>Watch Free Now</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <PWAInstallButton variant="secondary" />
                <button
                  type="button"
                  onClick={handleSharePublicApp}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#F2B705]/40 bg-[#F2B705]/10 px-4 py-3 text-xs font-semibold text-[#F2B705] transition-colors hover:bg-[#F2B705]/20 whitespace-nowrap shrink-0"
                >
                  {copiedAppLink ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Share2 className="h-3.5 w-3.5" />
                  )}
                  <span>{copiedAppLink ? 'Public App Link Copied' : 'Share Public App'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyWebsiteUrl}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#131317] px-4 py-3 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
                >
                  {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedLink ? 'Website Link Copied' : 'Copy Website Link'}</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[300px] overflow-hidden rounded-2xl border border-white/10 bg-[#131317]">
                <img
                  src={HERO_BACKDROP_IMAGE}
                  alt="MyReel private screening room showcasing classic animated reels and feature cinema"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent"
                  aria-hidden="true"
                />
                <div className="absolute inset-x-0 bottom-0 p-6">
                  <p className="font-mono text-xs tabular-nums text-[#F2B705]">
                    ANDROID PWA &amp; WEB STREAMING APP
                  </p>
                  <p className="mt-1 font-display text-xl font-semibold text-white">
                    Built for Cartoons, Feature Cinema &amp; Community Reviews
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-Column Quantified Overview Strip */}
          <div className="mt-12 grid grid-cols-2 gap-6 border-t border-white/10 pt-8 lg:grid-cols-4">
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-[#F4F4F5]">
                {totalEpisodes} Episodes
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Playable cartoon streams across Seasons 1–3
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-[#F4F4F5]">
                {FEATURE_MOVIES_CATALOG.length} Movies ({vipMoviesCount} VIP)
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Full-length animated and classic cinema features
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-[#F4F4F5]">
                11+ Series Guides
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                Naruto, iCarly, SpongeBob, Teen Titans Go!, Batman
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-semibold tabular-nums text-[#F4F4F5]">
                {proof.totalPeople} {proof.totalPeople === 1 ? 'Viewer' : 'Viewers'}
              </p>
              <p className="mt-1 text-xs text-zinc-400">
                {proof.totalVideoPlays} total video plays recorded live
              </p>
            </div>
          </div>
        </section>

        {/* Core Capabilities Asymmetric Bento Grid */}
        <section id="capabilities" className="border-t border-white/10 py-16">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-[#F2B705]">
              What MyReel Delivers
            </p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#F4F4F5] sm:text-3xl text-balance">
              Everything inside the app, designed for smooth watching and sharing.
            </h2>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-3">
            {/* 01 - Wide Bento Card */}
            <article className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#131317] lg:col-span-2">
              <div className="relative h-56 overflow-hidden bg-[#09090B]">
                <img
                  src="/src/assets/images/cartoon_superhero_1941_1795790740361.jpg"
                  alt="Classic superhero animation artwork inside MyReel"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#131317] via-black/30 to-transparent"
                  aria-hidden="true"
                />
              </div>
              <div className="p-6">
                <p className="font-mono text-xs tabular-nums text-[#F2B705]">
                  01. Season-by-Season Cartoon Streaming
                </p>
                <h3 className="mt-2 font-display text-xl font-semibold text-[#F4F4F5]">
                  Real Cartoon Episodes Organized Into Clean Seasons
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Stream Superman, Popeye the Sailor, Golden Age Looney &amp; Betty Boop shorts, and
                  Open Animation Anthology directly in the built-in HTML5 theater with resume
                  progress, speed toggles (1.0x, 1.25x, 1.5x), and automatic next-episode
                  handoff.
                </p>
              </div>
            </article>

            {/* 02 - Narrow Bento Card */}
            <article className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#131317] lg:col-span-1">
              <div className="relative h-56 overflow-hidden bg-[#09090B]">
                <img
                  src="/src/assets/images/movie_noir_comedy_1795790742080.jpg"
                  alt="Classic cinema VIP movie showcase"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#131317] via-black/30 to-transparent"
                  aria-hidden="true"
                />
              </div>
              <div className="p-6">
                <p className="font-mono text-xs tabular-nums text-[#F2B705]">
                  02. VIP Cinema &amp; Passcode Access
                </p>
                <h3 className="mt-2 font-display text-xl font-semibold text-[#F4F4F5]">
                  Protected Opening Lock &amp; VIP Vault
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Opens with a friendly passcode screen (1234) and a reverse-order clue for VIP
                  feature movies (4321), keeping 12 marquee films curated inside the VIP Selection.
                </p>
              </div>
            </article>

            {/* 03 - Narrow Bento Card */}
            <article className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#131317] lg:col-span-1">
              <div className="relative h-56 overflow-hidden bg-[#09090B]">
                <img
                  src="/src/assets/images/cartoon_sailor_classic_1795790741009.jpg"
                  alt="Classic animated adventure series artwork"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#131317] via-black/30 to-transparent"
                  aria-hidden="true"
                />
              </div>
              <div className="p-6">
                <p className="font-mono text-xs tabular-nums text-[#F2B705]">
                  03. Full Series Guides &amp; Live Audience Board
                </p>
                <h3 className="mt-2 font-display text-xl font-semibold text-[#F4F4F5]">
                  Track Episodes &amp; See Everyone Using the App
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Browse Full Series guides for Naruto, Naruto: Shippūden, iCarly, Henry Danger,
                  SpongeBob, and Teen Titans Go!, and watch live viewer activity and library charts
                  right on screen.
                </p>
              </div>
            </article>

            {/* 04 - Wide Bento Card */}
            <article className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#131317] lg:col-span-2">
              <div className="relative h-56 overflow-hidden bg-[#09090B]">
                <img
                  src="/src/assets/images/cartoon_fantasy_short_1795790740966.jpg"
                  alt="MyReel fun arcade games and Android PWA showcase"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#131317] via-black/30 to-transparent"
                  aria-hidden="true"
                />
              </div>
              <div className="p-6">
                <p className="font-mono text-xs tabular-nums text-[#F2B705]">
                  04. Original Arcade, Fighting Tournament &amp; Creator Studio
                </p>
                <h3 className="mt-2 font-display text-xl font-semibold text-[#F4F4F5]">
                  Sonic vs. Shadow, Strongman, 25-Fighter Arena, Sprint Runner &amp; Popular Hits
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Save all 7 friends and defeat Shadow, rescue 10 people across 20 Strongman
                  levels, battle 25 fighters across 10 levels, clear Sprint Runner (5 levels x 10
                  chapters), enjoy today’s Popular Games, or build your own HTML5 &amp; quiz games
                  inside MyReel.
                </p>
              </div>
            </article>
          </div>
        </section>

        {/* Catalog Preview Strip */}
        <section id="catalog-preview" className="border-t border-white/10 py-16">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#F2B705]">
                Featured Library Preview
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#F4F4F5] sm:text-3xl">
                Ready to Stream the Moment You Open the App
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenApp}
              className="inline-flex items-center gap-2 self-start rounded-lg bg-[#F2B705] px-4 py-2 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531] whitespace-nowrap shrink-0"
            >
              <Film className="h-3.5 w-3.5" />
              <span>Enter Library (Passcode 1234)</span>
            </button>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {CARTOON_SERIES_CATALOG.map((series) => {
              const epCount = series.seasons.reduce((acc, s) => acc + s.episodes.length, 0);
              return (
                <div
                  key={series.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#131317]"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#09090B]">
                    {series.imageUrl ? (
                      <img
                        src={series.imageUrl}
                        alt={series.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center p-4 text-center">
                        <span className="font-display text-sm font-semibold text-zinc-300">
                          {series.title}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="p-5">
                    <p className="text-xs text-zinc-400 tabular-nums">
                      {series.seasons.length} Seasons · {epCount} Episodes
                    </p>
                    <h3 className="mt-1.5 font-display text-base font-semibold text-[#F4F4F5]">
                      {series.title}
                    </h3>
                    <p className="mt-1 text-xs text-zinc-400 line-clamp-2">{series.synopsis}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Live Community Proof & Real App Reviews */}
        <section id="community-proof" className="border-t border-white/10 py-16">
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium tracking-wide text-[#F2B705]">
                Live App Activity &amp; Ratings
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#F4F4F5] sm:text-3xl">
                Real Ratings From Viewers
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                Every score and review below comes directly from real MyReel viewers inside the
                app. Open the app to post your own rating or comment on any cartoon or movie.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-4">
                <div className="rounded-xl border border-white/10 bg-[#131317] p-4">
                  <p className="text-xs text-zinc-400">App Rating</p>
                  <p className="mt-1 flex items-center gap-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F4F4F5]">
                    <span>{proof.totalReviews > 0 ? proof.averageRating.toFixed(1) : 'New'}</span>
                    <Star className="h-4 w-4 fill-[#F2B705] text-[#F2B705]" />
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-500 tabular-nums">
                    {proof.totalReviews} {proof.totalReviews === 1 ? 'review' : 'reviews'}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-[#131317] p-4">
                  <p className="text-xs text-zinc-400">Streams Played</p>
                  <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#F4F4F5]">
                    {proof.totalVideoPlays}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-500 tabular-nums">
                    Across {proof.totalPeople} {proof.totalPeople === 1 ? 'person' : 'people'}
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7">
              {proof.recentReviews.length === 0 ? (
                <div className="flex h-full flex-col justify-center rounded-2xl border border-white/10 bg-[#131317] p-8">
                  <p className="font-display text-lg font-semibold text-[#F4F4F5]">
                    Be the First to Review MyReel
                  </p>
                  <p className="mt-2 text-sm text-zinc-400">
                    Launch the app and visit the Play Store section to leave a 5-star review or
                    comment on your favorite cartoon series.
                  </p>
                  <div className="mt-5">
                    <button
                      type="button"
                      onClick={onOpenApp}
                      className="rounded-lg bg-[#F2B705] px-4 py-2 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531]"
                    >
                      Open App &amp; Rate
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {proof.recentReviews.map((rev) => (
                    <article
                      key={rev.id}
                      className="rounded-2xl border border-white/10 bg-[#131317] p-5"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-display text-sm font-semibold text-[#F4F4F5]">
                          {rev.author}
                        </p>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`h-3.5 w-3.5 ${
                                star <= rev.rating
                                  ? 'fill-[#F2B705] text-[#F2B705]'
                                  : 'text-zinc-700'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-zinc-300">{rev.comment}</p>
                    </article>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Contact & Feedback Section */}
        <section id="contact" className="border-t border-white/10 py-16">
          <div className="grid gap-8 rounded-2xl border border-white/10 bg-[#131317] p-6 sm:p-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-medium tracking-wide text-[#F2B705]">
                Get in Touch &amp; Request Shows
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold text-[#F4F4F5]">
                Questions, Feedback, or Series Requests?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                Send a note directly to the MyReel team to suggest new cartoons, feature
                movies, or Google Play Store feedback.
              </p>
              <div className="mt-6">
                <button
                  type="button"
                  onClick={onOpenApp}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#09090B] px-5 py-2.5 text-xs font-semibold text-zinc-200 transition-colors hover:border-[#F2B705]/50 hover:text-white"
                >
                  <span>Go to MyReel App</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <form onSubmit={handleInquirySubmit} className="space-y-4 lg:col-span-7">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="site-name" className="block text-xs text-zinc-400">
                    Your Name
                  </label>
                  <input
                    id="site-name"
                    type="text"
                    maxLength={60}
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#09090B] px-4 py-2.5 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="site-email" className="block text-xs text-zinc-400">
                    Email Address
                  </label>
                  <input
                    id="site-email"
                    type="email"
                    maxLength={120}
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#09090B] px-4 py-2.5 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="site-message" className="block text-xs text-zinc-400">
                  Message
                </label>
                <textarea
                  id="site-message"
                  rows={3}
                  maxLength={600}
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  placeholder="Share feedback or tell us which cartoon series you want added next..."
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#09090B] px-4 py-2.5 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
                />
              </div>

              {formError && <p className="text-xs text-rose-400">{formError}</p>}
              {formSuccess && <p className="text-xs text-emerald-400">{formSuccess}</p>}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-5 py-2.5 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{sending ? 'Sending...' : 'Send Message'}</span>
                </button>
              </div>
            </form>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 py-12">
        <div className="mx-auto max-w-[1280px] px-6 text-xs text-zinc-500">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div className="space-y-2">
              <MyReelLogo size="md" />
              <p className="text-zinc-400">
                Rated 4+ · Web &amp; Android PWA Entertainment Platform
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-5 text-zinc-400">
              <a href="#overview" className="hover:text-white transition-colors">
                Overview
              </a>
              <a href="#capabilities" className="hover:text-white transition-colors">
                Features
              </a>
              <a href="#catalog-preview" className="hover:text-white transition-colors">
                Catalog
              </a>
              <a href="#community-proof" className="hover:text-white transition-colors">
                Reviews
              </a>
              <button
                type="button"
                onClick={onOpenApp}
                className="rounded-lg bg-[#F2B705] px-4 py-2 font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531]"
              >
                Open MyReel App
              </button>
            </div>
          </div>
          <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-5 text-[11px] sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} MyReel Entertainment. All rights reserved.</p>
            <p>Instant browser &amp; Android PWA streaming · Free public access.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
