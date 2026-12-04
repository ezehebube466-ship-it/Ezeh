import { FormEvent, useState } from 'react';
import {
  Bookmark,
  Check,
  Film,
  Link2,
  Play,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { DynamicStreamItem } from '../data/catalog';
import { PosterArtwork } from './PosterArtwork';
import { getStoredViewerName, getVisitorId, setStoredViewerName } from '../utils/activityTracker';

export interface UserSubmittedVideo {
  id: string;
  title: string;
  creator: string;
  category: 'Cartoon' | 'TV Show' | 'Movie' | 'Short Video' | 'Music & Fun';
  year: string;
  description: string;
  mp4Url: string;
  embedUrl?: string;
  posterAccent: string;
  posterTone: string;
  sourceType: 'upload' | 'link';
  visitorId?: string;
  createdAt: string;
}

interface CommunityVideosSectionProps {
  videos: UserSubmittedVideo[];
  loading?: boolean;
  onPlayVideo: (item: DynamicStreamItem) => void;
  onVideosUpdated: (nextVideos: UserSubmittedVideo[]) => void;
  onActivityTracked?: () => void;
  savedIds: string[];
  onToggleSave: (id: string) => void;
  videoStatsMap: Record<
    string,
    { averageRating: number; ratingCount: number; commentCount: number }
  >;
  sectionId?: string;
  limit?: number;
  onViewAll?: () => void;
  compactHeader?: boolean;
}

const CATEGORIES: UserSubmittedVideo['category'][] = [
  'Cartoon',
  'TV Show',
  'Movie',
  'Short Video',
  'Music & Fun',
];

export function CommunityVideosSection({
  videos,
  loading = false,
  onPlayVideo,
  onVideosUpdated,
  onActivityTracked,
  savedIds,
  onToggleSave,
  videoStatsMap,
  sectionId = 'community-videos',
  limit,
  onViewAll,
  compactHeader = false,
}: CommunityVideosSectionProps) {
  const [composerOpen, setComposerOpen] = useState(false);
  const [mode, setMode] = useState<'upload' | 'link'>('upload');
  const [title, setTitle] = useState('');
  const [creator, setCreator] = useState(() => getStoredViewerName());
  const [category, setCategory] = useState<UserSubmittedVideo['category']>('Cartoon');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [description, setDescription] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const currentVisitorId = getVisitorId();
  const visibleVideos = typeof limit === 'number' ? videos.slice(0, limit) : videos;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);

    if (!title.trim()) {
      setError('Please enter a title for your video.');
      return;
    }
    if (!creator.trim()) {
      setError('Please enter your name.');
      return;
    }

    let resolvedUrl = linkUrl.trim();
    if (mode === 'upload') {
      if (!selectedFile) {
        setError('Please pick a video file (.mp4, .webm, or .mov) from your device.');
        return;
      }
      if (selectedFile.size > 60 * 1024 * 1024) {
        setError('Video file must be 60 MB or smaller.');
        return;
      }
    } else if (!resolvedUrl) {
      setError('Please paste a video link (MP4, YouTube, Vimeo, or Internet Archive).');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'upload' && selectedFile) {
        setStatusMessage('Uploading your video file...');
        const uploadRes = await fetch(
          `/api/user-videos/upload?filename=${encodeURIComponent(selectedFile.name)}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': selectedFile.type || 'video/mp4',
            },
            body: selectedFile,
          }
        );
        const uploadJson = (await uploadRes.json()) as { videoUrl?: string; error?: string };
        if (!uploadRes.ok || !uploadJson.videoUrl) {
          throw new Error(uploadJson.error || 'Video upload failed.');
        }
        resolvedUrl = uploadJson.videoUrl;
      }

      setStatusMessage('Publishing to MyReel...');
      const cleanCreator = creator.trim();
      setStoredViewerName(cleanCreator);

      const res = await fetch('/api/user-videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          creator: cleanCreator,
          category,
          year: year.trim(),
          description: description.trim(),
          videoUrl: resolvedUrl,
          visitorId: currentVisitorId,
        }),
      });
      const json = (await res.json()) as {
        videos?: UserSubmittedVideo[];
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || 'Could not publish video.');
      }
      if (Array.isArray(json.videos)) {
        onVideosUpdated(json.videos);
      }

      setTitle('');
      setDescription('');
      setLinkUrl('');
      setSelectedFile(null);
      setStatusMessage('Your video is now live on MyReel!');
      setComposerOpen(false);
      onActivityTracked?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add video right now.');
      setStatusMessage(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    setError(null);
    try {
      const res = await fetch(
        `/api/user-videos/${encodeURIComponent(id)}?visitorId=${encodeURIComponent(currentVisitorId)}`,
        { method: 'DELETE' }
      );
      const json = (await res.json()) as { videos?: UserSubmittedVideo[]; error?: string };
      if (!res.ok) {
        throw new Error(json.error || 'Unable to remove video.');
      }
      if (Array.isArray(json.videos)) {
        onVideosUpdated(json.videos);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to remove video.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section id={sectionId} className="border-t border-white/10 py-14">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#F2B705]">
            Shared by Viewers · Upload or Link
          </p>
          <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#F4F4F5] sm:text-3xl">
            {compactHeader ? 'Viewer Uploads & Shared Videos' : 'Community Videos — Add Your Own'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {onViewAll && videos.length > (limit ?? 0) && (
            <button
              type="button"
              onClick={onViewAll}
              className="text-xs font-semibold text-[#F2B705] hover:underline whitespace-nowrap shrink-0"
            >
              See All ({videos.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setComposerOpen((prev) => !prev);
              setError(null);
              setStatusMessage(null);
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-4 py-2.5 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531] whitespace-nowrap shrink-0"
          >
            {composerOpen ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
            <span>{composerOpen ? 'Close Form' : 'Add Your Video'}</span>
          </button>
        </div>
      </div>

      {statusMessage && !composerOpen && (
        <p className="mt-4 text-xs font-medium text-emerald-400">{statusMessage}</p>
      )}

      {composerOpen && (
        <form
          onSubmit={handleSubmit}
          className="mt-6 rounded-2xl border border-[#F2B705]/30 bg-[#131317] p-6"
        >
          <div className="flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#F4F4F5]">
                Publish a Video to MyReel
              </h3>
              <p className="mt-0.5 text-xs text-zinc-400">
                Upload an MP4/WebM/MOV file from your phone or computer, or paste a video link.
              </p>
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#09090B] p-1 self-start">
              <button
                type="button"
                onClick={() => {
                  setMode('upload');
                  setError(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'upload' ? 'bg-[#F2B705] text-[#09090B]' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload File</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('link');
                  setError(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  mode === 'link' ? 'bg-[#F2B705] text-[#09090B]' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Link2 className="h-3.5 w-3.5" />
                <span>Paste Video Link</span>
              </button>
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2">
              <label htmlFor="uv-title" className="block text-xs text-zinc-400">
                Video Title
              </label>
              <input
                id="uv-title"
                type="text"
                maxLength={90}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Saturday Cartoon Mashup or Family Highlight"
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2.5 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="uv-creator" className="block text-xs text-zinc-400">
                Your Name
              </label>
              <input
                id="uv-creator"
                type="text"
                maxLength={40}
                value={creator}
                onChange={(e) => setCreator(e.target.value)}
                placeholder="Your display name"
                className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2.5 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="uv-category" className="block text-xs text-zinc-400">
                  Category
                </label>
                <select
                  id="uv-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as UserSubmittedVideo['category'])}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2.5 text-sm text-[#F4F4F5] focus:border-[#F2B705] focus:outline-none"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="uv-year" className="block text-xs text-zinc-400">
                  Year
                </label>
                <input
                  id="uv-year"
                  type="text"
                  maxLength={4}
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  placeholder="2026"
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] px-3 py-2.5 font-mono text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="mt-4">
            {mode === 'upload' ? (
              <div>
                <label htmlFor="uv-file" className="block text-xs text-zinc-400">
                  Video File (MP4, WebM, or MOV · up to 60 MB)
                </label>
                <label
                  htmlFor="uv-file"
                  className="mt-1.5 flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-dashed border-white/20 bg-[#09090B] px-4 py-3.5 text-xs text-zinc-300 transition-colors hover:border-[#F2B705]/60"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Upload className="h-4 w-4 shrink-0 text-[#F2B705]" />
                    <span className="truncate">
                      {selectedFile
                        ? `${selectedFile.name} (${(selectedFile.size / (1024 * 1024)).toFixed(1)} MB)`
                        : 'Choose a video file from your device...'}
                    </span>
                  </div>
                  <span className="rounded-lg bg-white/10 px-3 py-1 font-semibold text-white shrink-0">
                    Browse
                  </span>
                </label>
                <input
                  id="uv-file"
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime,video/*"
                  className="sr-only"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                />
              </div>
            ) : (
              <div>
                <label htmlFor="uv-link" className="block text-xs text-zinc-400">
                  Video URL (Direct MP4, YouTube, Vimeo, or Internet Archive link)
                </label>
                <input
                  id="uv-link"
                  type="url"
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=... or https://example.com/video.mp4"
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2.5 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
                />
              </div>
            )}
          </div>

          <div className="mt-4">
            <label htmlFor="uv-desc" className="block text-xs text-zinc-400">
              Short Description (optional)
            </label>
            <textarea
              id="uv-desc"
              rows={2}
              maxLength={400}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tell viewers what this video is about..."
              className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#09090B] px-3.5 py-2.5 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
            />
          </div>

          {error && <p className="mt-3 text-xs text-rose-400">{error}</p>}
          {statusMessage && <p className="mt-3 text-xs text-[#F2B705]">{statusMessage}</p>}

          <div className="mt-5 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setComposerOpen(false)}
              className="rounded-xl border border-white/15 bg-[#09090B] px-4 py-2.5 text-xs font-medium text-zinc-300 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-5 py-2.5 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531] disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{submitting ? 'Publishing...' : 'Publish to MyReel'}</span>
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-64 animate-pulse rounded-2xl bg-[#131317]" />
          ))}
        </div>
      ) : visibleVideos.length === 0 ? (
        <div className="mt-6 flex flex-col items-start justify-between gap-4 rounded-2xl border border-white/10 bg-[#131317] p-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Film className="mt-0.5 h-5 w-5 shrink-0 text-[#F2B705]" aria-hidden="true" />
            <div>
              <p className="font-display text-base font-semibold text-[#F4F4F5]">
                No viewer videos added yet
              </p>
              <p className="mt-0.5 text-xs text-zinc-400">
                Be the first person to upload an MP4 video or share a video link so everyone on
                MyReel can watch, rate, and comment on it.
              </p>
            </div>
          </div>
          {!composerOpen && (
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#F2B705] hover:text-[#09090B] whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add First Video</span>
            </button>
          )}
        </div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visibleVideos.map((video) => {
            const isSaved = savedIds.includes(video.id);
            const isOwner = Boolean(video.visitorId && video.visitorId === currentVisitorId);
            const stats = videoStatsMap[video.id];

            return (
              <article
                key={video.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#131317] transition-colors hover:border-white/25"
              >
                <PosterArtwork
                  title={video.title}
                  subtitle={video.creator}
                  year={video.year}
                  accentColor={video.posterAccent}
                  toneColor={video.posterTone}
                />
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-zinc-400 tabular-nums">
                      <span>{video.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>By {video.creator}</span>
                      {stats && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#F2B705]">
                            {stats.averageRating.toFixed(1)}★ ({stats.commentCount})
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="mt-1 font-display text-base font-semibold text-[#F4F4F5] line-clamp-1">
                      {video.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-zinc-400 line-clamp-2">
                      {video.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onPlayVideo({
                          id: video.id,
                          title: video.title,
                          year: video.year,
                          creator: `${video.creator} · ${video.category}`,
                          description: video.description,
                          durationSeconds: 0,
                          mp4Url: video.mp4Url,
                          embedUrl: video.embedUrl || '',
                          kind: 'archive',
                        })
                      }
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#F2B705] hover:text-[#09090B] whitespace-nowrap shrink-0"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>Watch Video</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleSave(video.id)}
                      aria-label={isSaved ? 'Remove from My List' : 'Add to My List'}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors shrink-0 ${
                        isSaved
                          ? 'border-[#F2B705]/50 bg-[#F2B705]/15 text-[#F2B705]'
                          : 'border-white/15 bg-white/5 text-zinc-300 hover:bg-white/10'
                      }`}
                    >
                      {isSaved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                    </button>

                    {isOwner && (
                      <button
                        type="button"
                        disabled={deletingId === video.id}
                        onClick={() => handleDelete(video.id)}
                        aria-label="Remove your video"
                        title="Remove your video"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-zinc-400 transition-colors hover:border-rose-500/40 hover:text-rose-400 disabled:opacity-40 shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
