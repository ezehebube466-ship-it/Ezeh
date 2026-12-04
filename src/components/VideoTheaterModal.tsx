import { FormEvent, useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  MessageSquare,
  MonitorPlay,
  Share2,
  Star,
  X,
} from 'lucide-react';
import { getStoredViewerName, getVisitorId, setStoredViewerName } from '../utils/activityTracker';
import {
  CartoonSeries,
  DynamicStreamItem,
  FeatureMovie,
  PlayableEpisode,
  formatRuntime,
} from '../data/catalog';

export type ActivePlayback =
  | {
      kind: 'episode';
      series: CartoonSeries;
      episode: PlayableEpisode;
    }
  | {
      kind: 'movie';
      movie: FeatureMovie;
    }
  | {
      kind: 'archive';
      item: DynamicStreamItem;
    };

interface VideoCommentItem {
  id: string;
  author: string;
  rating: number;
  comment: string;
  createdAt: string;
  episodeLabel?: string;
}

interface VideoTheaterModalProps {
  playback: ActivePlayback | null;
  onClose: () => void;
  onSelectEpisode: (series: CartoonSeries, episode: PlayableEpisode) => void;
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onProgressUpdate: (id: string, currentTime: number, duration: number) => void;
  getSavedTime: (id: string) => number;
  onVideoFeedbackSubmitted?: () => void;
}

export function VideoTheaterModal({
  playback,
  onClose,
  onSelectEpisode,
  savedIds,
  onToggleSave,
  onProgressUpdate,
  getSavedTime,
  onVideoFeedbackSubmitted,
}: VideoTheaterModalProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [useEmbed, setUseEmbed] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [activeSeasonNum, setActiveSeasonNum] = useState<number>(1);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [videoAverageRating, setVideoAverageRating] = useState<number>(0);
  const [videoRatingCount, setVideoRatingCount] = useState<number>(0);
  const [videoComments, setVideoComments] = useState<VideoCommentItem[]>([]);
  const [loadingComments, setLoadingComments] = useState<boolean>(false);
  const [commentAuthor, setCommentAuthor] = useState<string>(() => getStoredViewerName());
  const [commentRating, setCommentRating] = useState<number>(5);
  const [commentText, setCommentText] = useState<string>('');
  const [postingComment, setPostingComment] = useState<boolean>(false);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [copiedShare, setCopiedShare] = useState<boolean>(false);

  const activeMediaId = playback
    ? playback.kind === 'episode'
      ? playback.series.id
      : playback.kind === 'movie'
        ? playback.movie.id
        : playback.item.id
    : '';

  useEffect(() => {
    if (!playback) return;
    const needsEmbed =
      playback.kind === 'archive' && !playback.item.mp4Url && Boolean(playback.item.embedUrl);
    setUseEmbed(needsEmbed);
    setVideoError(false);
    setPlaybackRate(1);
    setCommentError(null);
    if (playback.kind === 'episode') {
      setActiveSeasonNum(playback.episode.season);
    }
  }, [playback]);

  useEffect(() => {
    if (!activeMediaId) return;
    let cancelled = false;
    setLoadingComments(true);

    async function loadFeedback() {
      try {
        const res = await fetch(`/api/community/videos/${encodeURIComponent(activeMediaId)}`);
        if (!res.ok) return;
        const json = (await res.json()) as {
          averageRating: number;
          ratingCount: number;
          comments: VideoCommentItem[];
        };
        if (!cancelled) {
          setVideoAverageRating(json.averageRating ?? 0);
          setVideoRatingCount(json.ratingCount ?? 0);
          setVideoComments(Array.isArray(json.comments) ? json.comments : []);
        }
      } catch {
        // ignore transient network errors
      } finally {
        if (!cancelled) {
          setLoadingComments(false);
        }
      }
    }

    loadFeedback();
    return () => {
      cancelled = true;
    };
  }, [activeMediaId]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    if (!playback) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const vid = videoRef.current;
      if (!vid) return;

      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        if (vid.paused) {
          vid.play().catch(() => {});
        } else {
          vid.pause();
        }
      } else if (e.key === 'm' || e.key === 'M') {
        vid.muted = !vid.muted;
      } else if (e.key === 'f' || e.key === 'F') {
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        } else {
          vid.requestFullscreen?.().catch(() => {});
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [playback, onClose]);

  if (!playback) return null;

  const mediaId =
    playback.kind === 'episode'
      ? playback.series.id
      : playback.kind === 'movie'
        ? playback.movie.id
        : playback.item.id;

  const progressKey =
    playback.kind === 'episode'
      ? playback.episode.id
      : playback.kind === 'movie'
        ? playback.movie.id
        : playback.item.id;

  const isSaved = savedIds.includes(mediaId);

  const title =
    playback.kind === 'episode'
      ? `${playback.series.title} — ${playback.episode.title}`
      : playback.kind === 'movie'
        ? playback.movie.title
        : playback.item.title;

  const subtitle =
    playback.kind === 'episode'
      ? `Season ${playback.episode.season}, Episode ${playback.episode.episode} · ${playback.episode.year} · ${formatRuntime(playback.episode.durationSeconds)}`
      : playback.kind === 'movie'
        ? `${playback.movie.director} · ${playback.movie.year} · ${playback.movie.genre} · ${formatRuntime(playback.movie.durationSeconds)}`
        : `${playback.item.creator} · ${playback.item.year} · ${formatRuntime(playback.item.durationSeconds)}`;

  const synopsis =
    playback.kind === 'episode'
      ? playback.episode.synopsis
      : playback.kind === 'movie'
        ? playback.movie.synopsis
        : playback.item.description || 'Archival public-domain stream from the Internet Archive.';

  const mp4Url =
    playback.kind === 'episode'
      ? playback.episode.mp4Url
      : playback.kind === 'movie'
        ? playback.movie.mp4Url
        : playback.item.mp4Url;

  const hasDirectMp4 = Boolean(mp4Url);

  const embedUrl =
    playback.kind === 'episode'
      ? playback.episode.embedUrl
      : playback.kind === 'movie'
        ? playback.movie.embedUrl
        : playback.item.embedUrl;

  let prevEpisode: PlayableEpisode | null = null;
  let nextEpisode: PlayableEpisode | null = null;
  if (playback.kind === 'episode') {
    const allEpisodes = playback.series.seasons.flatMap((s) => s.episodes);
    const idx = allEpisodes.findIndex((ep) => ep.id === playback.episode.id);
    if (idx > 0) {
      prevEpisode = allEpisodes[idx - 1];
    }
    if (idx >= 0 && idx < allEpisodes.length - 1) {
      nextEpisode = allEpisodes[idx + 1];
    }
  }

  const handleShareCurrentVideo = async () => {
    const publicUrl =
      typeof window === 'undefined'
        ? 'https://ais-pre-la553kctr243ywbatsuw7i-491637753762.europe-west2.run.app'
        : window.location.hostname.startsWith('ais-dev-')
          ? window.location.origin.replace('ais-dev-', 'ais-pre-')
          : window.location.origin;

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${title} — MyReel`,
          text: `Watch "${title}" free on MyReel!`,
          url: publicUrl,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopiedShare(true);
      setTimeout(() => setCopiedShare(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const activeSeason =
    playback.kind === 'episode'
      ? playback.series.seasons.find((s) => s.seasonNumber === activeSeasonNum) ??
        playback.series.seasons[0]
      : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="relative flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#0F0F13]">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div className="min-w-0">
            <h2 className="font-display truncate text-lg font-semibold text-[#F4F4F5] sm:text-xl">
              {title}
            </h2>
            <p className="mt-0.5 truncate text-xs text-zinc-400 tabular-nums">{subtitle}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hasDirectMp4 && !useEmbed && !videoError && (
              <div className="hidden sm:flex items-center rounded-lg border border-white/15 bg-white/5 p-0.5">
                {[1, 1.25, 1.5].map((rate) => (
                  <button
                    key={rate}
                    type="button"
                    onClick={() => setPlaybackRate(rate)}
                    className={`rounded-md px-2 py-1 text-xs font-mono tabular-nums transition-colors ${
                      playbackRate === rate
                        ? 'bg-[#F2B705] text-[#09090B] font-semibold'
                        : 'text-zinc-300 hover:text-white'
                    }`}
                  >
                    {rate === 1 ? '1.0x' : `${rate}x`}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={handleShareCurrentVideo}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-[#F2B705]/50 hover:text-white whitespace-nowrap shrink-0"
            >
              {copiedShare ? (
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <Share2 className="h-3.5 w-3.5 text-[#F2B705]" />
              )}
              <span className="hidden sm:inline">{copiedShare ? 'Link Copied' : 'Share'}</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(mediaId)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isSaved
                  ? 'border-[#F2B705]/40 bg-[#F2B705]/15 text-[#F2B705]'
                  : 'border-white/15 bg-white/5 text-zinc-200 hover:bg-white/10'
              }`}
            >
              {isSaved ? <Check className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
              <span>{isSaved ? 'Saved' : 'My List'}</span>
            </button>

            {hasDirectMp4 && !useEmbed && !videoError && (
              <button
                type="button"
                onClick={() => {
                  if (videoRef.current) {
                    if (document.fullscreenElement) {
                      document.exitFullscreen().catch(() => {});
                    } else {
                      videoRef.current.requestFullscreen?.().catch(() => {});
                    }
                  }
                }}
                aria-label="Toggle fullscreen"
                title="Fullscreen (F)"
                className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-zinc-200 transition-colors hover:bg-white/10 shrink-0"
              >
                <Maximize2 className="h-3.5 w-3.5" />
              </button>
            )}

            {hasDirectMp4 && (
              <button
                type="button"
                onClick={() => setUseEmbed((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
                title="Switch between direct MP4 video player and embedded player"
              >
                <MonitorPlay className="h-3.5 w-3.5" />
                <span className="hidden md:inline">
                  {useEmbed ? 'Direct Player' : 'Embed Player'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close theater"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-zinc-300 transition-colors hover:bg-white/15 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto">
          <div className="bg-black">
            {videoError && embedUrl && (
              <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#131317] px-6 py-2 text-xs text-zinc-300">
                <span>Switched automatically to the backup stream player for smooth playback.</span>
                <button
                  type="button"
                  onClick={() => setVideoError(false)}
                  className="text-xs font-medium text-[#F2B705] hover:underline whitespace-nowrap shrink-0"
                >
                  Retry Direct MP4
                </button>
              </div>
            )}
            {!hasDirectMp4 || useEmbed || videoError ? (
              <iframe
                src={embedUrl}
                title={title}
                allowFullScreen
                className="aspect-video w-full border-0"
              />
            ) : (
              <video
                key={mp4Url}
                ref={videoRef}
                src={mp4Url}
                controls
                autoPlay
                playsInline
                className="aspect-video w-full bg-black"
                onLoadedMetadata={() => {
                  if (videoRef.current) {
                    videoRef.current.playbackRate = playbackRate;
                  }
                  const saved = getSavedTime(progressKey);
                  if (videoRef.current && saved > 10 && saved < videoRef.current.duration - 15) {
                    videoRef.current.currentTime = saved;
                  }
                }}
                onTimeUpdate={() => {
                  if (videoRef.current && videoRef.current.duration) {
                    onProgressUpdate(
                      progressKey,
                      videoRef.current.currentTime,
                      videoRef.current.duration
                    );
                  }
                }}
                onEnded={() => {
                  if (playback.kind === 'episode' && nextEpisode) {
                    onSelectEpisode(playback.series, nextEpisode);
                  }
                }}
                onError={() => setVideoError(true)}
              />
            )}
          </div>

          <div className="grid gap-6 p-6 lg:grid-cols-12">
            <div className={playback.kind === 'episode' ? 'lg:col-span-5' : 'lg:col-span-12'}>
              <p className="text-sm leading-relaxed text-zinc-300">{synopsis}</p>

              {hasDirectMp4 && !useEmbed && !videoError && (
                <p className="mt-3 hidden text-[11px] text-zinc-500 sm:block">
                  Shortcuts: Space to play/pause · M to mute · F for fullscreen · Esc to close
                </p>
              )}

              {playback.kind === 'episode' && (prevEpisode || nextEpisode) && (
                <div className="mt-5 flex flex-wrap items-center gap-2.5">
                  {prevEpisode && (
                    <button
                      type="button"
                      onClick={() => onSelectEpisode(playback.series, prevEpisode)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      <span>
                        Prev: S{prevEpisode.season} E{prevEpisode.episode}
                      </span>
                    </button>
                  )}
                  {nextEpisode && (
                    <button
                      type="button"
                      onClick={() => onSelectEpisode(playback.series, nextEpisode)}
                      className="inline-flex items-center gap-2 rounded-lg bg-[#F2B705] px-4 py-2 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531] whitespace-nowrap shrink-0"
                    >
                      <span>
                        Next: S{nextEpisode.season} E{nextEpisode.episode} · {nextEpisode.title}
                      </span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              )}
            </div>

            {playback.kind === 'episode' && activeSeason && (
              <div className="border-t border-white/10 pt-5 lg:col-span-7 lg:border-t-0 lg:border-l lg:pl-6 lg:pt-0">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-sm font-semibold text-[#F4F4F5]">
                    Episodes
                  </h3>
                  <div className="flex items-center gap-1 rounded-lg bg-white/5 p-1">
                    {playback.series.seasons.map((season) => (
                      <button
                        key={season.seasonNumber}
                        type="button"
                        onClick={() => setActiveSeasonNum(season.seasonNumber)}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          activeSeason.seasonNumber === season.seasonNumber
                            ? 'bg-[#F2B705] text-[#09090B]'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        {season.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-3 space-y-2">
                  {activeSeason.episodes.map((ep) => {
                    const active = ep.id === playback.episode.id;
                    const savedSec = getSavedTime(ep.id);
                    const pct =
                      savedSec > 5 && ep.durationSeconds > 0
                        ? Math.min(100, Math.round((savedSec / ep.durationSeconds) * 100))
                        : 0;
                    return (
                      <button
                        key={ep.id}
                        type="button"
                        onClick={() => onSelectEpisode(playback.series, ep)}
                        className={`flex w-full flex-col gap-2 rounded-xl border px-4 py-3 text-left transition-colors ${
                          active
                            ? 'border-[#F2B705]/50 bg-[#F2B705]/10 text-white'
                            : 'border-white/10 bg-white/[0.02] text-zinc-300 hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="flex w-full items-center justify-between gap-4">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-zinc-400">
                              <span>
                                S{ep.season} · E{ep.episode}
                              </span>
                              <span aria-hidden="true">/</span>
                              <span>{ep.year}</span>
                              {pct > 0 && (
                                <>
                                  <span aria-hidden="true">/</span>
                                  <span className="text-[#F2B705]">{pct}% watched</span>
                                </>
                              )}
                            </div>
                            <p className="mt-0.5 truncate text-sm font-medium text-[#F4F4F5]">
                              {ep.title}
                            </p>
                          </div>
                          <span className="font-mono text-xs tabular-nums text-zinc-400 shrink-0">
                            {formatRuntime(ep.durationSeconds)}
                          </span>
                        </div>
                        {pct > 0 && (
                          <div className="h-1 w-full overflow-hidden rounded-full bg-white/10">
                            <div className="h-full bg-[#F2B705]" style={{ width: `${pct}%` }} />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Per-Video Ratings & Viewer Comments */}
          <div className="border-t border-white/10 px-6 pb-6 pt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <h3 className="font-display text-sm font-semibold text-[#F4F4F5]">
                  Rate &amp; Comment on This Video
                </h3>
                <span className="inline-flex items-center gap-1 font-mono text-xs tabular-nums text-zinc-300">
                  <Star className="h-3.5 w-3.5 fill-[#F2B705] text-[#F2B705]" />
                  <span>{videoRatingCount > 0 ? videoAverageRating.toFixed(1) : 'Unrated'}</span>
                  <span className="text-zinc-500">({videoRatingCount})</span>
                </span>
              </div>
              <span className="text-xs text-zinc-500">
                Share your rating &amp; notes with other viewers
              </span>
            </div>

            <form
              onSubmit={async (e: FormEvent) => {
                e.preventDefault();
                setCommentError(null);
                if (!commentAuthor.trim()) {
                  setCommentError('Please enter your name.');
                  return;
                }
                if (!commentText.trim()) {
                  setCommentError('Please enter a comment.');
                  return;
                }
                setPostingComment(true);
                try {
                  const episodeLabel =
                    playback.kind === 'episode'
                      ? `S${playback.episode.season} E${playback.episode.episode} · ${playback.episode.title}`
                      : undefined;
                  const cleanAuthor = commentAuthor.trim();
                  setStoredViewerName(cleanAuthor);
                  const res = await fetch(
                    `/api/community/videos/${encodeURIComponent(mediaId)}`,
                    {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        author: cleanAuthor,
                        rating: commentRating,
                        comment: commentText.trim(),
                        visitorId: getVisitorId(),
                        videoTitle: title,
                        ...(episodeLabel ? { episodeLabel } : {}),
                      }),
                    }
                  );
                  const json = (await res.json()) as {
                    averageRating: number;
                    ratingCount: number;
                    comments: VideoCommentItem[];
                    error?: string;
                  };
                  if (!res.ok) {
                    setCommentError(json.error || 'Unable to post comment.');
                    return;
                  }
                  setVideoAverageRating(json.averageRating ?? 0);
                  setVideoRatingCount(json.ratingCount ?? 0);
                  setVideoComments(Array.isArray(json.comments) ? json.comments : []);
                  setCommentText('');
                  setCommentRating(5);
                  onVideoFeedbackSubmitted?.();
                } catch {
                  setCommentError('Network error while posting comment.');
                } finally {
                  setPostingComment(false);
                }
              }}
              className="mt-4 rounded-xl border border-white/10 bg-[#09090B]/70 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="text"
                  maxLength={40}
                  value={commentAuthor}
                  onChange={(e) => setCommentAuthor(e.target.value)}
                  placeholder="Your name"
                  className="w-full rounded-lg border border-white/10 bg-[#131317] px-3 py-2 text-xs text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none sm:w-56"
                />
                <div className="flex items-center gap-1" aria-label="Video star rating">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setCommentRating(star)}
                      aria-label={`Rate video ${star} ${star === 1 ? 'star' : 'stars'}`}
                      className="rounded p-1 transition-transform hover:scale-110"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          star <= commentRating
                            ? 'fill-[#F2B705] text-[#F2B705]'
                            : 'text-zinc-600'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="ml-1.5 font-mono text-xs tabular-nums text-zinc-400">
                    {commentRating}/5
                  </span>
                </div>
              </div>

              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  maxLength={400}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  placeholder="Write a comment about this video..."
                  className="flex-1 rounded-lg border border-white/10 bg-[#131317] px-3 py-2 text-xs text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={postingComment}
                  className="rounded-lg bg-[#F2B705] px-4 py-2 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531] disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {postingComment ? 'Posting...' : 'Post Comment'}
                </button>
              </div>
              {commentError && <p className="mt-2 text-xs text-rose-400">{commentError}</p>}
            </form>

            <div className="mt-4 space-y-2.5">
              {loadingComments ? (
                <p className="text-xs text-zinc-500">Loading comments...</p>
              ) : videoComments.length === 0 ? (
                <div className="flex items-center gap-2 text-xs text-zinc-500">
                  <MessageSquare className="h-3.5 w-3.5 text-zinc-500" />
                  <span>No comments on this video yet. Be the first to leave one.</span>
                </div>
              ) : (
                videoComments.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-white/10 bg-[#131317]/80 px-4 py-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-xs font-semibold text-[#F4F4F5]">
                          {item.author}
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`h-2.5 w-2.5 ${
                                star <= item.rating
                                  ? 'fill-[#F2B705] text-[#F2B705]'
                                  : 'text-zinc-700'
                              }`}
                            />
                          ))}
                        </span>
                        {item.episodeLabel && (
                          <span className="text-[11px] text-zinc-500">· {item.episodeLabel}</span>
                        )}
                      </div>
                      <span className="font-mono text-[11px] text-zinc-500">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-300">{item.comment}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
