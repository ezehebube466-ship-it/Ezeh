import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, ExternalLink, Play, Search, Tv } from 'lucide-react';
import { DynamicStreamItem } from '../data/catalog';
import { trackActivity } from '../utils/activityTracker';

interface EpisodeItem {
  id: number;
  season: number;
  number: number;
  name: string;
  airdate: string;
  runtime: number;
  summary: string;
}

interface SeasonGroup {
  seasonNumber: number;
  episodes: EpisodeItem[];
}

interface ShowGuide {
  id: number;
  name: string;
  year: string;
  status: string;
  genres: string[];
  network: string;
  officialSite: string | null;
  summary: string;
  seasons: SeasonGroup[];
}

interface SearchShowSummary {
  id: number;
  name: string;
  year: string;
  network: string;
  genres: string[];
}

const FEATURED_SERIES = [
  { label: 'Teen Titans Go!', query: 'teen titans go' },
  { label: 'iCarly (Nickelodeon)', query: '808' },
  { label: 'Henry Danger (Full Series)', query: 'henry danger' },
  { label: 'Danger Force', query: 'danger force' },
  { label: 'SpongeBob SquarePants', query: 'spongebob squarepants' },
  { label: 'CoComelon', query: 'cocomelon' },
  { label: 'Boss Baby', query: 'boss baby' },
  { label: 'Naruto (Full Series)', query: '495' },
  { label: 'Naruto: Shippūden', query: '488' },
  { label: 'The Batman', query: 'the batman' },
  { label: 'Superman Animated', query: 'superman the animated series' },
];

interface SeriesExplorerProps {
  watchedGuideEpisodes: number[];
  onToggleWatchedEpisode: (episodeId: number) => void;
  onJumpToFreeSuperman: () => void;
  onPlayDynamicItem: (item: DynamicStreamItem, detailLabel?: string) => void;
  onSearchTvVideo?: (query: string) => void;
  onActivityTracked?: () => void;
}

export function SeriesExplorer({
  watchedGuideEpisodes,
  onToggleWatchedEpisode,
  onJumpToFreeSuperman,
  onPlayDynamicItem,
  onSearchTvVideo,
  onActivityTracked,
}: SeriesExplorerProps) {
  const [selectedQuery, setSelectedQuery] = useState<string>('teen titans go');
  const [searchInput, setSearchInput] = useState<string>('');
  const [episodeFilter, setEpisodeFilter] = useState<string>('');
  const [searchResults, setSearchResults] = useState<SearchShowSummary[]>([]);
  const [showGuide, setShowGuide] = useState<ShowGuide | null>(null);
  const [activeSeasonNum, setActiveSeasonNum] = useState<number | 'all'>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [searching, setSearching] = useState<boolean>(false);
  const [watchingKey, setWatchingKey] = useState<string | null>(null);
  const [watchError, setWatchError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const hasMountedRef = useRef(false);

  const loadShowByIdOrQuery = async (idOrQuery: string | number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`/api/shows/${encodeURIComponent(String(idOrQuery))}/episodes`);
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Could not load series seasons.');
      }
      setShowGuide(data);
      setWatchError(null);
      const firstSeason = data.seasons?.[0]?.seasonNumber ?? 1;
      setActiveSeasonNum(firstSeason);
      if (hasMountedRef.current && data?.name) {
        trackActivity({
          action: 'explore_series',
          targetId: `show-${data.id}`,
          targetTitle: data.name,
          detail: `${data.seasons?.length ?? 1} seasons`,
        }).then(() => onActivityTracked?.());
      }
      hasMountedRef.current = true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load series guide.');
    } finally {
      setLoading(false);
    }
  };

  const handleWatchOnApp = async (ep?: EpisodeItem) => {
    if (!showGuide) return;
    if (!ep && showGuide.name.toLowerCase().includes('superman')) {
      onJumpToFreeSuperman();
      return;
    }
    const key = ep ? String(ep.id) : 'show';
    setWatchingKey(key);
    setWatchError(null);
    try {
      const params = new URLSearchParams({ show: showGuide.name });
      if (ep) {
        params.set('episode', ep.name);
        params.set('season', String(ep.season));
        params.set('number', String(ep.number));
      }
      const res = await fetch(`/api/shows/watch?${params.toString()}`);
      const data = (await res.json()) as {
        id?: string;
        title?: string;
        year?: string;
        creator?: string;
        description?: string;
        durationSeconds?: number;
        mp4Url?: string;
        embedUrl?: string;
        error?: string;
      };
      if (!res.ok || (!data.mp4Url && !data.embedUrl)) {
        throw new Error(
          data.error || `No full stream matched "${showGuide.name}" right now.`
        );
      }
      onPlayDynamicItem(
        {
          id: data.id || `series-${showGuide.id}`,
          title: data.title || (ep ? `${showGuide.name} — ${ep.name}` : showGuide.name),
          year: data.year || showGuide.year,
          creator: data.creator || showGuide.network,
          description: data.description || ep?.summary || showGuide.summary,
          durationSeconds: data.durationSeconds || 0,
          mp4Url: data.mp4Url || '',
          embedUrl:
            data.embedUrl || `https://archive.org/embed/${encodeURIComponent(data.id || '')}`,
          kind: 'archive',
        },
        ep ? `${showGuide.name} · S${ep.season} E${ep.number}` : showGuide.name
      );
    } catch (err) {
      setWatchError(err instanceof Error ? err.message : 'Unable to stream this series right now.');
    } finally {
      setWatchingKey(null);
    }
  };

  useEffect(() => {
    loadShowByIdOrQuery(selectedQuery);
  }, [selectedQuery]);

  const handleSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (!trimmed) return;
    setSearching(true);
    setError(null);
    try {
      const response = await fetch(`/api/shows/search?q=${encodeURIComponent(trimmed)}`);
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Search failed.');
      }
      setSearchResults(data.shows ?? []);
      if (data.shows?.[0]) {
        setSelectedQuery('');
        loadShowByIdOrQuery(data.shows[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to search series.');
    } finally {
      setSearching(false);
    }
  };

  const currentSeason =
    activeSeasonNum === 'all'
      ? null
      : showGuide?.seasons.find((s) => s.seasonNumber === activeSeasonNum) ?? showGuide?.seasons[0];

  const rawSeasonEpisodes = showGuide
    ? activeSeasonNum === 'all'
      ? showGuide.seasons.flatMap((s) => s.episodes)
      : currentSeason?.episodes ?? []
    : [];

  const cleanEpFilter = episodeFilter.trim().toLowerCase();
  const displayedEpisodes = cleanEpFilter
    ? rawSeasonEpisodes.filter(
        (ep) =>
          ep.name.toLowerCase().includes(cleanEpFilter) ||
          (ep.summary ?? '').toLowerCase().includes(cleanEpFilter)
      )
    : rawSeasonEpisodes;

  const totalEpisodeCount = showGuide
    ? showGuide.seasons.reduce((sum, s) => sum + s.episodes.length, 0)
    : 0;

  return (
    <section id="series-guide" className="border-t border-white/10 py-16">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-[#F2B705]">
            Television &amp; Cartoon Season Guide
          </p>
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#F4F4F5] sm:text-3xl text-balance">
            Browse Season 1, Season 2 &amp; Full Series Episodes
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            Explore complete season-by-season and full-series episodes for Teen Titans Go!,
            iCarly, Henry Danger, Danger Force, SpongeBob SquarePants, CoComelon, Boss Baby, Naruto,
            Naruto: Shippūden, Batman, and Superman.
          </p>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex w-full max-w-md items-center gap-2">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search Henry Danger, iCarly, SpongeBob, Batman..."
              aria-label="Search cartoon or TV series"
              className="w-full rounded-lg border border-white/15 bg-[#131317] py-2.5 pl-9 pr-3 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="rounded-lg bg-white/10 px-4 py-2.5 text-xs font-semibold text-[#F4F4F5] transition-colors hover:bg-white/20 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {searching ? 'Searching...' : 'Find Show'}
          </button>
        </form>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        {FEATURED_SERIES.map((preset) => {
          const isSelected = selectedQuery === preset.query;
          return (
            <button
              key={preset.query}
              type="button"
              onClick={() => {
                setSearchResults([]);
                setSelectedQuery(preset.query);
              }}
              className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isSelected
                  ? 'border-[#F2B705] bg-[#F2B705] text-[#09090B]'
                  : 'border-white/10 bg-[#131317] text-zinc-300 hover:border-white/25 hover:text-white'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {searchResults.length > 1 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-b border-white/10 pb-4">
          <span className="text-xs text-zinc-400">Matches:</span>
          {searchResults.slice(0, 6).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => loadShowByIdOrQuery(item.id)}
              className={`rounded-md px-2.5 py-1 text-xs transition-colors whitespace-nowrap shrink-0 ${
                showGuide?.id === item.id
                  ? 'bg-white text-[#09090B] font-medium'
                  : 'bg-white/5 text-zinc-300 hover:bg-white/10'
              }`}
            >
              {item.name} ({item.year})
            </button>
          ))}
        </div>
      )}

      <div className="mt-6 rounded-2xl border border-white/10 bg-[#131317] p-6">
        {loading ? (
          <div className="space-y-4">
            <div className="h-6 w-64 animate-pulse rounded bg-white/10" />
            <div className="h-4 w-full max-w-xl animate-pulse rounded bg-white/5" />
            <div className="grid gap-3 pt-2 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="h-28 animate-pulse rounded-xl bg-white/5" />
              ))}
            </div>
          </div>
        ) : error ? (
          <div className="py-8 text-center">
            <p className="text-sm text-rose-400">{error}</p>
            <button
              type="button"
              onClick={() => loadShowByIdOrQuery(selectedQuery || 'teen titans go')}
              className="mt-3 rounded-lg border border-white/15 px-4 py-2 text-xs font-medium text-white hover:bg-white/10"
            >
              Retry
            </button>
          </div>
        ) : showGuide ? (
          <div>
            <div className="flex flex-col gap-4 border-b border-white/10 pb-5 md:flex-row md:items-start md:justify-between">
              <div className="max-w-3xl">
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 tabular-nums">
                  <Tv className="h-3.5 w-3.5 text-[#F2B705]" aria-hidden="true" />
                  <span>{showGuide.network}</span>
                  <span aria-hidden="true">·</span>
                  <span>Premiered {showGuide.year}</span>
                  <span aria-hidden="true">·</span>
                  <span>{showGuide.seasons.length} Seasons</span>
                </div>
                <h3 className="mt-1.5 font-display text-2xl font-semibold text-[#F4F4F5]">
                  {showGuide.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-300 line-clamp-3">
                  {showGuide.summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={watchingKey === 'show'}
                  onClick={() => handleWatchOnApp()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#F2B705] px-4 py-2 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531] disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>
                    {watchingKey === 'show' ? 'Loading Stream...' : 'Watch Show on App'}
                  </span>
                </button>
                {onSearchTvVideo && (
                  <button
                    type="button"
                    onClick={() => onSearchTvVideo(showGuide.name)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-[#F2B705]/50 hover:text-white whitespace-nowrap shrink-0"
                  >
                    <Search className="h-3.5 w-3.5 text-[#F2B705]" />
                    <span>Browse All Matches</span>
                  </button>
                )}
                {showGuide.officialSite && (
                  <a
                    href={showGuide.officialSite}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
                  >
                    <span>Official Network</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>

            {watchError && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
                <span>{watchError}</span>
                {onSearchTvVideo && (
                  <button
                    type="button"
                    onClick={() => onSearchTvVideo(showGuide.name)}
                    className="font-semibold text-[#F2B705] hover:underline whitespace-nowrap shrink-0"
                  >
                    Search TV Archive
                  </button>
                )}
              </div>
            )}

            {showGuide.seasons.length > 0 && (
              <div className="mt-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setActiveSeasonNum('all')}
                      className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                        activeSeasonNum === 'all'
                          ? 'bg-[#F2B705] text-[#09090B]'
                          : 'bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      Full Series ({totalEpisodeCount})
                    </button>
                    {showGuide.seasons.map((season) => (
                      <button
                        key={season.seasonNumber}
                        type="button"
                        onClick={() => setActiveSeasonNum(season.seasonNumber)}
                        className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                          activeSeasonNum !== 'all' &&
                          currentSeason?.seasonNumber === season.seasonNumber
                            ? 'bg-[#F2B705] text-[#09090B]'
                            : 'bg-white/5 text-zinc-400 hover:bg-white/10 hover:text-white'
                        }`}
                      >
                        Season {season.seasonNumber} ({season.episodes.length})
                      </button>
                    ))}
                  </div>

                  <div className="relative w-full sm:w-56 shrink-0">
                    <Search
                      className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={episodeFilter}
                      onChange={(e) => setEpisodeFilter(e.target.value)}
                      placeholder="Filter episode titles..."
                      aria-label="Filter episodes by title"
                      className="w-full rounded-lg border border-white/10 bg-[#09090B] py-1.5 pl-8 pr-3 text-xs text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
                    />
                  </div>
                </div>

                {displayedEpisodes.length > 0 ? (
                  <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {displayedEpisodes.map((ep) => {
                      const watched = watchedGuideEpisodes.includes(ep.id);
                      return (
                        <div
                          key={ep.id}
                          className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#09090B]/70 p-4"
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums text-zinc-400">
                              <span>
                                S{ep.season} · E{ep.number}
                              </span>
                              <span>
                                {ep.airdate} · {ep.runtime}m
                              </span>
                            </div>
                            <h4 className="mt-1.5 font-display text-sm font-semibold text-[#F4F4F5]">
                              {ep.name}
                            </h4>
                            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400 line-clamp-3">
                              {ep.summary}
                            </p>
                          </div>

                          <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                            <button
                              type="button"
                              onClick={() => onToggleWatchedEpisode(ep.id)}
                              className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors ${
                                watched ? 'text-[#F2B705]' : 'text-zinc-400 hover:text-zinc-200'
                              }`}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>{watched ? 'Watched' : 'Mark Watched'}</span>
                            </button>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={watchingKey === String(ep.id)}
                                onClick={() => handleWatchOnApp(ep)}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#F2B705] px-3 py-1.5 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531] disabled:opacity-50 whitespace-nowrap shrink-0"
                              >
                                <Play className="h-3 w-3 fill-current" />
                                <span>
                                  {watchingKey === String(ep.id) ? 'Loading...' : 'Watch on App'}
                                </span>
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-5 flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#09090B]/70 px-4 py-3 text-xs text-zinc-400">
                    <span>No episodes matched &ldquo;{episodeFilter}&rdquo;.</span>
                    <button
                      type="button"
                      onClick={() => setEpisodeFilter('')}
                      className="font-semibold text-[#F2B705] hover:underline"
                    >
                      Clear Filter
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}
