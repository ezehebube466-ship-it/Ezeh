import { useCallback, useEffect, useState } from 'react';
import { Play, Search } from 'lucide-react';
import { DynamicStreamItem } from '../data/catalog';
import { PosterArtwork } from './PosterArtwork';
import { trackActivity } from '../utils/activityTracker';

interface ArchiveSearchResult {
  id: string;
  title: string;
  year: string;
  creator: string;
  description: string;
  downloads: number;
}

export type ArchiveSearchFilterType = 'all' | 'tv' | 'cartoons' | 'movies';

interface ArchiveSearchSectionProps {
  onPlayArchiveItem: (item: DynamicStreamItem) => void;
  onActivityTracked?: () => void;
  initialQuery?: string;
  initialType?: ArchiveSearchFilterType;
  searchTriggerKey?: number;
}

const QUICK_VAULT_TOPICS: Array<{ label: string; q: string; type: ArchiveSearchFilterType }> = [
  { label: 'Classic TV Shows', q: 'classic tv', type: 'tv' },
  { label: 'Twilight Zone & Sci-Fi TV', q: 'twilight zone', type: 'all' },
  { label: 'Cartoon Network TV', q: 'cartoon network', type: 'all' },
  { label: 'TV Broadcasts & News', q: 'television broadcast', type: 'tv' },
  { label: 'Superman Cartoons', q: 'superman', type: 'cartoons' },
  { label: 'Charlie Chaplin Movies', q: 'charlie chaplin', type: 'movies' },
];

export function ArchiveSearchSection({
  onPlayArchiveItem,
  onActivityTracked,
  initialQuery,
  initialType,
  searchTriggerKey,
}: ArchiveSearchSectionProps) {
  const [query, setQuery] = useState(initialQuery ?? '');
  const [filterType, setFilterType] = useState<ArchiveSearchFilterType>(initialType ?? 'all');
  const [results, setResults] = useState<ArchiveSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const runSearch = useCallback(
    async (term: string, type: ArchiveSearchFilterType) => {
      const clean = term.trim();
      if (!clean) return;
      setLoading(true);
      setError(null);
      setHasSearched(true);
      trackActivity({
        action: 'search_archive',
        targetTitle: clean,
        detail: `${type} filter`,
      }).then(() => onActivityTracked?.());
      try {
        const response = await fetch(
          `/api/archive/search?q=${encodeURIComponent(clean)}&type=${encodeURIComponent(type)}`
        );
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || 'Video search failed.');
        }
        setResults(data.items ?? []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to search TV and video archive.');
      } finally {
        setLoading(false);
      }
    },
    [onActivityTracked]
  );

  useEffect(() => {
    if (!searchTriggerKey || !initialQuery?.trim()) return;
    const nextType = initialType ?? 'all';
    setQuery(initialQuery);
    setFilterType(nextType);
    runSearch(initialQuery, nextType);
  }, [searchTriggerKey, initialQuery, initialType, runSearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(query, filterType);
  };

  const handleStreamItem = async (item: ArchiveSearchResult) => {
    setResolvingId(item.id);
    setError(null);
    try {
      const response = await fetch(`/api/archive/resolve/${encodeURIComponent(item.id)}`);
      const data = await response.json();
      if (!response.ok && !data.embedUrl) {
        throw new Error(data.error || 'No video stream available for this title.');
      }
      if (data.mp4Url || data.embedUrl) {
        onPlayArchiveItem({
          id: item.id,
          title: data.title || item.title,
          year: data.year || item.year,
          creator: data.creator || item.creator,
          description: data.description || item.description,
          durationSeconds: data.durationSeconds || 0,
          mp4Url: data.mp4Url || '',
          embedUrl: data.embedUrl,
          kind: 'archive',
        });
      } else {
        throw new Error(data.error || 'No video stream available for this title.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start video stream.');
    } finally {
      setResolvingId(null);
    }
  };

  return (
    <section id="vault-search" className="border-t border-white/10 py-16">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-[#F2B705]">
            Television, Cartoons &amp; Open Video Search
          </p>
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#F4F4F5] sm:text-3xl text-balance">
            Search Any Television Video, Cartoon &amp; Movie
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            Search thousands of videos shown on television — classic TV shows, Cartoon Network &amp;
            Nickelodeon broadcasts, TV news broadcasts, animated reels, and feature films — and stream
            any match directly in the screening room.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#131317] p-1 border border-white/10 self-start">
          {(['all', 'tv', 'cartoons', 'movies'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setFilterType(tab);
                if (query.trim()) {
                  runSearch(query, tab);
                }
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filterType === tab
                  ? 'bg-[#F2B705] text-[#09090B]'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {tab === 'all'
                ? 'All TV & Video'
                : tab === 'tv'
                  ? 'Television'
                  : tab === 'cartoons'
                    ? 'Cartoons'
                    : 'Movies'}
            </button>
          ))}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any video shown on TV (e.g. I Love Lucy, Twilight Zone, Cartoon Network, CNN, SpongeBob, Superman)..."
            aria-label="Search television videos, cartoons, and movies"
            className="w-full rounded-xl border border-white/15 bg-[#131317] py-3 pl-10 pr-4 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="rounded-xl bg-[#F2B705] px-6 py-3 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531] disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          {loading ? 'Searching...' : 'Search TV & Video'}
        </button>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {QUICK_VAULT_TOPICS.map((topic) => (
          <button
            key={topic.label}
            type="button"
            onClick={() => {
              setQuery(topic.q);
              setFilterType(topic.type);
              runSearch(topic.q, topic.type);
            }}
            className="rounded-lg border border-white/10 bg-[#131317] px-3 py-1.5 text-xs text-zinc-300 transition-colors hover:border-white/25 hover:text-white whitespace-nowrap shrink-0"
          >
            {topic.label}
          </button>
        ))}
      </div>

      {error && <p className="mt-4 text-sm text-rose-400">{error}</p>}

      {loading ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-64 animate-pulse rounded-2xl bg-[#131317]" />
          ))}
        </div>
      ) : results.length > 0 ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {results.map((item) => (
            <article
              key={item.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#131317]"
            >
              <PosterArtwork
                title={item.title}
                subtitle={item.creator}
                year={item.year}
                accentColor="#F2B705"
                toneColor="#18181B"
              />
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-zinc-400 tabular-nums">
                    <span>{item.year}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{item.creator}</span>
                  </div>
                  <h3 className="mt-1 font-display text-base font-semibold text-[#F4F4F5] line-clamp-1">
                    {item.title}
                  </h3>
                  {item.description && (
                    <p className="mt-1.5 text-xs leading-relaxed text-zinc-400 line-clamp-2">
                      {item.description}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleStreamItem(item)}
                  disabled={resolvingId === item.id}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#F2B705] hover:text-[#09090B] disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5" />
                  <span>{resolvingId === item.id ? 'Loading Stream...' : 'Stream Now'}</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : hasSearched ? (
        <p className="mt-8 text-sm text-zinc-400">
          No matching TV or video streams found for that query. Try switching to All TV &amp; Video
          or clicking a quick topic above.
        </p>
      ) : null}
    </section>
  );
}
