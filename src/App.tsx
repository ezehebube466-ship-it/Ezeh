import { FormEvent, useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Bookmark,
  Calendar,
  Check,
  Film,
  Gamepad2,
  Globe,
  Lock,
  Play,
  Plus,
  RefreshCw,
  Search,
  Share2,
  Shuffle,
  Star,
  Tv,
  Users,
} from 'lucide-react';
import {
  CARTOON_SERIES_CATALOG,
  CartoonSeries,
  DynamicStreamItem,
  FEATURE_MOVIES_CATALOG,
  FeatureMovie,
  HERO_BACKDROP_IMAGE,
  PlayableEpisode,
  formatRuntime,
} from './data/catalog';
import { Header } from './components/Header';
import { AppTab, MobileTabBar } from './components/MobileTabBar';
import { PosterArtwork } from './components/PosterArtwork';
import { ActivePlayback, VideoTheaterModal } from './components/VideoTheaterModal';
import { SeriesExplorer } from './components/SeriesExplorer';
import {
  ArchiveSearchFilterType,
  ArchiveSearchSection,
} from './components/ArchiveSearchSection';
import { FunGamesArcade, MiniGameId } from './components/FunGamesArcade';
import { PasscodeGate } from './components/PasscodeGate';
import { VipPasscodeModal } from './components/VipPasscodeModal';
import { CatalogChartBox } from './components/CatalogChartBox';
import { PlayStoreReviewsSection } from './components/PlayStoreReviewsSection';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { CommunityUsageBoard } from './components/CommunityUsageBoard';
import { CommunityVideosSection, UserSubmittedVideo } from './components/CommunityVideosSection';
import { AppWebsiteView } from './components/AppWebsiteView';
import { MyReelLogo } from './components/MyReelLogo';
import { trackActivity } from './utils/activityTracker';

const SAVED_LIST_KEY = 'silverreel_saved_list';
const PROGRESS_KEY = 'silverreel_playback_progress';
const WATCHED_GUIDE_KEY = 'silverreel_watched_guide_eps';
const UNLOCKED_SESSION_KEY = 'silverreel_unlocked';
const VIP_UNLOCKED_SESSION_KEY = 'silverreel_vip_unlocked';

type MovieGenreFilter = 'All' | 'VIP' | FeatureMovie['genre'];
type MovieSortOption = 'featured' | 'rated' | 'shortest' | 'classic';

interface ProgressRecord {
  currentTime: number;
  duration: number;
}

interface VideoCommunityStats {
  averageRating: number;
  ratingCount: number;
  commentCount: number;
}

interface MonthlyEditionPick {
  id: string;
  title: string;
  year: string;
  creator: string;
  description: string;
}

interface MonthlyEditionState {
  monthKey: string;
  monthLabel: string;
  themeTitle: string;
  nextUpdateLabel: string;
  updatedAt: string;
  items: MonthlyEditionPick[];
}

export default function App() {
  const [viewMode, setViewMode] = useState<'app' | 'website'>(() => {
    if (typeof window !== 'undefined' && window.location.pathname === '/website') {
      return 'website';
    }
    return 'app';
  });

  const openWebsite = useCallback(() => {
    setViewMode('website');
    if (typeof window !== 'undefined' && window.location.pathname !== '/website') {
      window.history.pushState(null, '', '/website');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openApp = useCallback(() => {
    setViewMode('app');
    if (typeof window !== 'undefined' && window.location.pathname === '/website') {
      window.history.pushState(null, '', '/');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setViewMode(window.location.pathname === '/website' ? 'website' : 'app');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const [unlocked, setUnlocked] = useState<boolean>(() => {
    try {
      if (typeof window !== 'undefined') {
        const saved = sessionStorage.getItem(UNLOCKED_SESSION_KEY);
        if (saved === 'locked') return false;
        if (saved === 'true') return true;
        const params = new URLSearchParams(window.location.search);
        if (params.get('public') === '1' || window.location.hostname.startsWith('ais-pre-')) {
          return true;
        }
      }
      return false;
    } catch {
      return false;
    }
  });
  const [copiedPublicUrl, setCopiedPublicUrl] = useState(false);
  const [vipUnlocked, setVipUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(VIP_UNLOCKED_SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [activeTab, setActiveTab] = useState<AppTab>('home');
  const [watchSectionFilter, setWatchSectionFilter] = useState<'all' | 'cartoons' | 'movies'>('all');
  const [homeTvInput, setHomeTvInput] = useState<string>('');
  const [tvSearchPreset, setTvSearchPreset] = useState<{
    query: string;
    type: ArchiveSearchFilterType;
    key: number;
  } | null>(null);
  const [pendingVipMovie, setPendingVipMovie] = useState<FeatureMovie | null>(null);
  const [vipModalOpen, setVipModalOpen] = useState<boolean>(false);
  const [gamePreset, setGamePreset] = useState<{ id: MiniGameId; key: number }>({
    id: 'strongman',
    key: 0,
  });
  const [playback, setPlayback] = useState<ActivePlayback | null>(null);
  const [selectedSeriesId, setSelectedSeriesId] = useState<string>(CARTOON_SERIES_CATALOG[0].id);
  const [selectedSeasonMap, setSelectedSeasonMap] = useState<Record<string, number>>({
    'superman-fleischer': 1,
    'popeye-sailor': 1,
    'blender-open-shorts': 1,
    'golden-age-toons': 1,
  });
  const [movieGenre, setMovieGenre] = useState<MovieGenreFilter>('All');
  const [watchQuery, setWatchQuery] = useState<string>('');
  const [movieSort, setMovieSort] = useState<MovieSortOption>('featured');

  const navigateTo = useCallback((tab: AppTab, sectionId?: string) => {
    setActiveTab(tab);
    if (sectionId) {
      requestAnimationFrame(() => {
        setTimeout(() => {
          document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
        }, 40);
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_LIST_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [progressMap, setProgressMap] = useState<Record<string, ProgressRecord>>(() => {
    try {
      const raw = localStorage.getItem(PROGRESS_KEY);
      return raw ? (JSON.parse(raw) as Record<string, ProgressRecord>) : {};
    } catch {
      return {};
    }
  });

  const [watchedGuideEpisodes, setWatchedGuideEpisodes] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem(WATCHED_GUIDE_KEY);
      return raw ? (JSON.parse(raw) as number[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_LIST_KEY, JSON.stringify(savedIds));
    } catch {
      // ignore storage quota errors
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      localStorage.setItem(WATCHED_GUIDE_KEY, JSON.stringify(watchedGuideEpisodes));
    } catch {
      // ignore storage quota errors
    }
  }, [watchedGuideEpisodes]);

  const [videoStatsMap, setVideoStatsMap] = useState<Record<string, VideoCommunityStats>>({});

  const loadVideoStats = useCallback(async () => {
    try {
      const res = await fetch('/api/community/videos');
      if (!res.ok) return;
      const json = (await res.json()) as { videos?: Record<string, VideoCommunityStats> };
      if (json.videos) {
        setVideoStatsMap(json.videos);
      }
    } catch {
      // ignore transient errors
    }
  }, []);

  useEffect(() => {
    loadVideoStats();
  }, [loadVideoStats]);

  const [userVideos, setUserVideos] = useState<UserSubmittedVideo[]>([]);
  const [loadingUserVideos, setLoadingUserVideos] = useState<boolean>(false);
  const [monthlyEdition, setMonthlyEdition] = useState<MonthlyEditionState | null>(null);
  const [loadingMonthly, setLoadingMonthly] = useState<boolean>(false);
  const [resolvingMonthlyId, setResolvingMonthlyId] = useState<string | null>(null);
  const [monthlyError, setMonthlyError] = useState<string | null>(null);

  const loadUserVideos = useCallback(async () => {
    setLoadingUserVideos(true);
    try {
      const res = await fetch('/api/user-videos');
      if (!res.ok) return;
      const json = (await res.json()) as { videos?: UserSubmittedVideo[] };
      if (Array.isArray(json.videos)) {
        setUserVideos(json.videos);
      }
    } catch {
      // ignore transient errors
    } finally {
      setLoadingUserVideos(false);
    }
  }, []);

  const loadMonthlyEdition = useCallback(async (forceRefresh = false) => {
    setLoadingMonthly(true);
    setMonthlyError(null);
    try {
      const res = await fetch(forceRefresh ? '/api/monthly-edition?refresh=1' : '/api/monthly-edition');
      if (!res.ok) return;
      const json = (await res.json()) as MonthlyEditionState;
      if (json && json.monthKey) {
        setMonthlyEdition(json);
      }
    } catch {
      setMonthlyError('Unable to refresh Monthly Edition right now.');
    } finally {
      setLoadingMonthly(false);
    }
  }, []);

  useEffect(() => {
    loadUserVideos();
    loadMonthlyEdition(false);
  }, [loadUserVideos, loadMonthlyEdition]);

  const [usageRefreshSignal, setUsageRefreshSignal] = useState<number>(0);
  const [homeCommunity, setHomeCommunity] = useState<{
    totalPeople: number;
    totalVideoPlays: number;
    averageRating: number;
    totalReviews: number;
    recentReviews: Array<{ id: string; author: string; rating: number; comment: string }>;
  }>({
    totalPeople: 0,
    totalVideoPlays: 0,
    averageRating: 0,
    totalReviews: 0,
    recentReviews: [],
  });

  const bumpUsageRefresh = useCallback(() => {
    setUsageRefreshSignal((n) => n + 1);
  }, []);

  useEffect(() => {
    if (!unlocked) return;
    trackActivity({ action: 'app_open' }).then(bumpUsageRefresh);
  }, [unlocked, bumpUsageRefresh]);

  useEffect(() => {
    if (!unlocked) return;
    let cancelled = false;
    async function loadHomeCommunity() {
      try {
        const [actRes, revRes] = await Promise.all([
          fetch('/api/activity/summary'),
          fetch('/api/community/app-reviews'),
        ]);
        const actJson = actRes.ok ? await actRes.json() : null;
        const revJson = revRes.ok ? await revRes.json() : null;
        if (!cancelled) {
          setHomeCommunity({
            totalPeople: actJson?.totalPeople ?? 0,
            totalVideoPlays: actJson?.totalVideoPlays ?? 0,
            averageRating: revJson?.averageRating ?? 0,
            totalReviews: revJson?.totalCount ?? 0,
            recentReviews: Array.isArray(revJson?.reviews) ? revJson.reviews.slice(0, 2) : [],
          });
        }
      } catch {
        // ignore transient errors
      }
    }
    loadHomeCommunity();
    return () => {
      cancelled = true;
    };
  }, [unlocked, usageRefreshSignal]);

  const handleToggleSave = (id: string) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleProgressUpdate = (id: string, currentTime: number, duration: number) => {
    setProgressMap((prev) => {
      const next = { ...prev, [id]: { currentTime, duration } };
      try {
        localStorage.setItem(PROGRESS_KEY, JSON.stringify(next));
      } catch {
        // ignore storage quota errors
      }
      return next;
    });
  };

  const getSavedTime = (id: string): number => progressMap[id]?.currentTime ?? 0;

  const handleToggleWatchedGuide = (episodeId: number) => {
    setWatchedGuideEpisodes((prev) =>
      prev.includes(episodeId) ? prev.filter((id) => id !== episodeId) : [...prev, episodeId]
    );
  };

  const activeSeries: CartoonSeries =
    CARTOON_SERIES_CATALOG.find((s) => s.id === selectedSeriesId) ?? CARTOON_SERIES_CATALOG[0];

  const activeSeasonNumber =
    selectedSeasonMap[activeSeries.id] ?? activeSeries.seasons[0].seasonNumber;

  const activeSeason =
    activeSeries.seasons.find((s) => s.seasonNumber === activeSeasonNumber) ??
    activeSeries.seasons[0];

  const cleanWatchQuery = watchQuery.trim().toLowerCase();

  const filteredCartoons = cleanWatchQuery
    ? CARTOON_SERIES_CATALOG.filter(
        (series) =>
          series.title.toLowerCase().includes(cleanWatchQuery) ||
          series.studio.toLowerCase().includes(cleanWatchQuery) ||
          series.genre.toLowerCase().includes(cleanWatchQuery) ||
          series.synopsis.toLowerCase().includes(cleanWatchQuery)
      )
    : CARTOON_SERIES_CATALOG;

  const baseFilteredMovies =
    movieGenre === 'All'
      ? FEATURE_MOVIES_CATALOG
      : movieGenre === 'VIP'
        ? FEATURE_MOVIES_CATALOG.filter((m) => m.vip)
        : FEATURE_MOVIES_CATALOG.filter((m) => m.genre === movieGenre);

  const queryFilteredMovies = cleanWatchQuery
    ? baseFilteredMovies.filter(
        (m) =>
          m.title.toLowerCase().includes(cleanWatchQuery) ||
          m.director.toLowerCase().includes(cleanWatchQuery) ||
          m.genre.toLowerCase().includes(cleanWatchQuery) ||
          m.year.includes(cleanWatchQuery)
      )
    : baseFilteredMovies;

  const filteredMovies = [...queryFilteredMovies].sort((a, b) => {
    if (movieSort === 'rated') {
      const rateA = videoStatsMap[a.id]?.averageRating ?? 0;
      const rateB = videoStatsMap[b.id]?.averageRating ?? 0;
      return rateB - rateA;
    }
    if (movieSort === 'shortest') {
      return a.durationSeconds - b.durationSeconds;
    }
    if (movieSort === 'classic') {
      return Number(a.year) - Number(b.year);
    }
    return 0;
  });

  const savedSeries = CARTOON_SERIES_CATALOG.filter((s) => savedIds.includes(s.id));
  const savedMovies = FEATURE_MOVIES_CATALOG.filter((m) => savedIds.includes(m.id));
  const savedUserVideos = userVideos.filter((v) => savedIds.includes(v.id));
  const freeSpotlightMovie =
    FEATURE_MOVIES_CATALOG.find((m) => !m.vip) ?? FEATURE_MOVIES_CATALOG[3];
  const freeMoviesShowcase = FEATURE_MOVIES_CATALOG.filter((m) => !m.vip).slice(0, 4);

  const continueWatchingItems = [
    ...CARTOON_SERIES_CATALOG.flatMap((series) =>
      series.seasons.flatMap((season) =>
        season.episodes
          .map((ep) => {
            const prog = progressMap[ep.id];
            if (!prog || prog.currentTime <= 5) return null;
            const pct = prog.duration > 0 ? Math.round((prog.currentTime / prog.duration) * 100) : 0;
            if (pct >= 96) return null;
            return {
              id: ep.id,
              title: `${series.title} · S${ep.season} E${ep.episode}`,
              subtitle: ep.title,
              pct: Math.max(5, pct),
              imageUrl: series.imageUrl,
              posterAccent: series.posterAccent,
              posterTone: series.posterTone,
              year: series.years,
              onResume: () => playSeriesEpisode(series, ep),
            };
          })
          .filter((x): x is NonNullable<typeof x> => Boolean(x))
      )
    ),
    ...FEATURE_MOVIES_CATALOG.map((movie) => {
      const prog = progressMap[movie.id];
      if (!prog || prog.currentTime <= 5) return null;
      const pct = prog.duration > 0 ? Math.round((prog.currentTime / prog.duration) * 100) : 0;
      if (pct >= 96) return null;
      return {
        id: movie.id,
        title: movie.title,
        subtitle: `${movie.year} · ${formatRuntime(movie.durationSeconds)}`,
        pct: Math.max(5, pct),
        imageUrl: movie.imageUrl,
        posterAccent: movie.posterAccent,
        posterTone: movie.posterTone,
        year: movie.year,
        onResume: () => handleOpenMovie(movie),
      };
    }).filter((x): x is NonNullable<typeof x> => Boolean(x)),
  ].slice(0, 4);

  const triggerHomeTvSearch = (rawQuery: string, type: ArchiveSearchFilterType = 'all') => {
    const clean = rawQuery.trim();
    if (!clean) {
      navigateTo('tv');
      return;
    }
    setHomeTvInput(clean);
    setTvSearchPreset({ query: clean, type, key: Date.now() });
    navigateTo('tv', 'vault-search');
  };

  const handleHomeTvFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    triggerHomeTvSearch(homeTvInput, 'all');
  };

  const playSeriesEpisode = (series: CartoonSeries, episode: PlayableEpisode) => {
    setPlayback({ kind: 'episode', series, episode });
    trackActivity({
      action: 'play_video',
      targetId: series.id,
      targetTitle: series.title,
      detail: `S${episode.season} E${episode.episode} · ${episode.title}`,
    }).then(bumpUsageRefresh);
  };

  const playDynamicItem = (item: DynamicStreamItem, detailLabel = 'TV & Video Search') => {
    setPlayback({ kind: 'archive', item });
    trackActivity({
      action: 'play_video',
      targetId: item.id,
      targetTitle: item.title,
      detail: detailLabel,
    }).then(bumpUsageRefresh);
  };

  const handlePlayMonthlyItem = async (pick: MonthlyEditionPick) => {
    setResolvingMonthlyId(pick.id);
    setMonthlyError(null);
    try {
      const res = await fetch(`/api/archive/resolve/${encodeURIComponent(pick.id)}`);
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
      if (!res.ok) {
        throw new Error(data.error || 'Unable to load stream right now.');
      }
      playDynamicItem(
        {
          id: data.id || pick.id,
          title: data.title || pick.title,
          year: data.year || pick.year,
          creator: data.creator || pick.creator,
          description: data.description || pick.description,
          durationSeconds: data.durationSeconds || 0,
          mp4Url: data.mp4Url || '',
          embedUrl:
            data.embedUrl || `https://archive.org/embed/${encodeURIComponent(data.id || pick.id)}`,
          kind: 'archive',
        },
        monthlyEdition?.monthLabel ? `Monthly Edition · ${monthlyEdition.monthLabel}` : 'Monthly Edition'
      );
    } catch (err) {
      setMonthlyError(err instanceof Error ? err.message : 'Unable to stream this monthly pick.');
    } finally {
      setResolvingMonthlyId(null);
    }
  };

  const handleSurpriseMe = () => {
    const freeMovies = FEATURE_MOVIES_CATALOG.filter((m) => !m.vip || vipUnlocked);
    const allEpisodes = CARTOON_SERIES_CATALOG.flatMap((series) =>
      series.seasons.flatMap((season) => season.episodes.map((ep) => ({ series, ep })))
    );
    const pickMovie = Math.random() < 0.45 && freeMovies.length > 0;
    if (pickMovie) {
      const choice = freeMovies[Math.floor(Math.random() * freeMovies.length)];
      handleOpenMovie(choice);
      return;
    }
    if (allEpisodes.length > 0) {
      const choice = allEpisodes[Math.floor(Math.random() * allEpisodes.length)];
      playSeriesEpisode(choice.series, choice.ep);
    }
  };

  const playFeatured = () => {
    const firstSeries = CARTOON_SERIES_CATALOG[0];
    const firstEpisode = firstSeries.seasons[0].episodes[0];
    playSeriesEpisode(firstSeries, firstEpisode);
  };

  const totalPlayableEpisodes = CARTOON_SERIES_CATALOG.reduce(
    (acc, s) => acc + s.seasons.reduce((sum, season) => sum + season.episodes.length, 0),
    0
  );

  const handleUnlock = () => {
    try {
      sessionStorage.setItem(UNLOCKED_SESSION_KEY, 'true');
    } catch {
      // ignore storage errors
    }
    setUnlocked(true);
  };

  const handleLock = () => {
    try {
      sessionStorage.setItem(UNLOCKED_SESSION_KEY, 'locked');
      sessionStorage.removeItem(VIP_UNLOCKED_SESSION_KEY);
    } catch {
      // ignore storage errors
    }
    setPlayback(null);
    setVipUnlocked(false);
    setUnlocked(false);
  };

  const handleSharePublicApp = async () => {
    const publicUrl =
      typeof window === 'undefined'
        ? 'https://ais-pre-la553kctr243ywbatsuw7i-491637753762.europe-west2.run.app'
        : window.location.hostname.startsWith('ais-dev-')
          ? window.location.origin.replace('ais-dev-', 'ais-pre-')
          : window.location.origin;

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'MyReel — Cartoons, TV & Classic Movies',
          text: 'Watch cartoon seasons, free movies, and search any video shown on television on MyReel.',
          url: publicUrl,
        });
        return;
      } catch {
        // fallback to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopiedPublicUrl(true);
      setTimeout(() => setCopiedPublicUrl(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleOpenMovie = (movie: FeatureMovie) => {
    if (movie.vip && !vipUnlocked) {
      setPendingVipMovie(movie);
      setVipModalOpen(true);
      return;
    }
    setPlayback({ kind: 'movie', movie });
    trackActivity({
      action: 'play_video',
      targetId: movie.id,
      targetTitle: movie.title,
      detail: `${movie.year} · ${movie.genre}`,
    }).then(bumpUsageRefresh);
  };

  const handleVipUnlockSuccess = () => {
    try {
      sessionStorage.setItem(VIP_UNLOCKED_SESSION_KEY, 'true');
    } catch {
      // ignore storage errors
    }
    setVipUnlocked(true);
    setVipModalOpen(false);
    trackActivity({
      action: 'unlock_vip',
      targetTitle: 'VIP Selection',
    }).then(bumpUsageRefresh);
    if (pendingVipMovie) {
      const movieToPlay = pendingVipMovie;
      setPlayback({ kind: 'movie', movie: movieToPlay });
      trackActivity({
        action: 'play_video',
        targetId: movieToPlay.id,
        targetTitle: movieToPlay.title,
        detail: `${movieToPlay.year} · VIP`,
      }).then(bumpUsageRefresh);
      setPendingVipMovie(null);
    }
  };

  const openMiniGame = (id: MiniGameId) => {
    setGamePreset({ id, key: Date.now() });
    navigateTo('games', 'fun-games');
  };

  if (viewMode === 'website') {
    return (
      <>
        <AppWebsiteView onOpenApp={openApp} />
        <OfflineIndicator />
      </>
    );
  }

  if (!unlocked) {
    return <PasscodeGate onUnlock={handleUnlock} onOpenWebsite={openWebsite} />;
  }

  return (
    <div id="top" className="min-h-screen bg-[#09090B] pb-16 text-[#F4F4F5] md:pb-0">
      <Header
        activeTab={activeTab}
        onSelectTab={(tab) => navigateTo(tab)}
        onWatchFeatured={playFeatured}
        onOpenWebsite={openWebsite}
      />

      <main className="mx-auto max-w-[1280px] px-6">
        {activeTab === 'home' && (
          <>
            {/* Editorial Split-Screen Hero */}
            <section className="py-10 lg:py-14">
              <div className="grid items-stretch gap-8 lg:grid-cols-12">
                <div className="flex flex-col justify-between lg:col-span-6">
                  <div>
                    <p className="text-xs font-medium tracking-wide text-[#F2B705]">
                      MyReel Cinema &amp; TV · Free Instant Streaming
                    </p>
                    <h1 className="mt-3 font-display text-4xl font-bold leading-[1.08] tracking-tight text-[#F4F4F5] sm:text-5xl text-balance">
                      Stream Classic Cartoons, Feature Movies &amp; Live TV.
                    </h1>
                    <p className="mt-4 max-w-xl text-base leading-relaxed text-zinc-400">
                      Press play right away — no sign-up required. Enjoy full cartoon seasons,{' '}
                      {FEATURE_MOVIES_CATALOG.length} curated feature films, television broadcasts,
                      and interactive arcade games in one fast theater.
                    </p>
                  </div>

                  <div className="mt-7 space-y-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={playFeatured}
                        className="inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-6 py-3 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531] whitespace-nowrap shrink-0"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        <span>Watch Superman S1 E1</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenMovie(freeSpotlightMovie)}
                        className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#131317] px-5 py-3 text-sm font-medium text-zinc-200 transition-colors hover:border-[#F2B705]/50 hover:bg-white/10 whitespace-nowrap shrink-0"
                      >
                        <Play className="h-3.5 w-3.5 text-[#F2B705]" />
                        <span>Play {freeSpotlightMovie.title} Free</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
                      <PWAInstallButton variant="secondary" />
                      <button
                        type="button"
                        onClick={handleSharePublicApp}
                        className="inline-flex items-center gap-2 rounded-xl border border-[#F2B705]/40 bg-[#F2B705]/10 px-4 py-2.5 text-xs font-semibold text-[#F2B705] transition-colors hover:bg-[#F2B705]/20 whitespace-nowrap shrink-0"
                      >
                        {copiedPublicUrl ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Share2 className="h-3.5 w-3.5" />
                        )}
                        <span>{copiedPublicUrl ? 'Public Link Copied' : 'Invite Friends'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={openWebsite}
                        className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#131317] px-4 py-2.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
                      >
                        <Globe className="h-3.5 w-3.5 text-[#F2B705]" />
                        <span>App Website</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <div className="relative h-full min-h-[280px] overflow-hidden rounded-2xl border border-white/10 bg-[#131317]">
                    <img
                      src={HERO_BACKDROP_IMAGE}
                      alt="MyReel repertory cinema screening room"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                    <div
                      className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent"
                      aria-hidden="true"
                    />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6">
                      <div>
                        <p className="text-xs font-mono tabular-nums text-[#F2B705]">
                          FEATURED PREMIERE · FLEISCHER STUDIOS · 1941
                        </p>
                        <p className="mt-1 font-display text-xl font-semibold text-white">
                          Superman: The Animated Series
                        </p>
                        <p className="mt-0.5 text-xs text-zinc-300 tabular-nums">
                          17 Remastered Episodes · Free Instant Playback
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={playFeatured}
                        aria-label="Play featured cartoon now"
                        className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F2B705] text-[#09090B] transition-transform hover:scale-105"
                      >
                        <Play className="h-4 w-4 fill-current" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* 4-Column Catalog Overview Strip */}
              <div className="mt-10 grid grid-cols-2 gap-4 border-t border-white/10 pt-8 lg:grid-cols-4">
                <div>
                  <p className="font-mono text-2xl font-semibold tabular-nums text-[#F4F4F5]">
                    {totalPlayableEpisodes}
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">Playable Cartoon Episodes</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-semibold tabular-nums text-[#F4F4F5]">
                    {FEATURE_MOVIES_CATALOG.length}
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">Full-Length Feature Movies</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-semibold tabular-nums text-[#F4F4F5]">
                    100% Free TV
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">Search Any Video Shown on TV</p>
                </div>
                <div>
                  <p className="font-mono text-2xl font-semibold tabular-nums text-[#F4F4F5]">
                    {homeCommunity.totalPeople}{' '}
                    {homeCommunity.totalPeople === 1 ? 'Viewer' : 'Viewers'}
                  </p>
                  <p className="mt-1 text-xs text-zinc-400 tabular-nums">
                    {homeCommunity.totalVideoPlays} plays recorded live
                  </p>
                </div>
              </div>
            </section>

            {/* Continue Watching Shelf */}
            {continueWatchingItems.length > 0 && (
              <section aria-label="Continue watching" className="border-t border-white/10 py-10">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-medium tracking-wide text-[#F2B705]">Pick Up Where You Left Off</p>
                    <h2 className="mt-1 font-display text-xl font-semibold text-[#F4F4F5]">
                      Continue Watching
                    </h2>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {continueWatchingItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={item.onResume}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#131317] text-left transition-colors hover:border-[#F2B705]/50"
                    >
                      <div className="flex items-center gap-3 p-3.5">
                        <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg">
                          <PosterArtwork
                            title={item.title}
                            subtitle={item.subtitle}
                            year={item.year}
                            imageUrl={item.imageUrl}
                            accentColor={item.posterAccent}
                            toneColor={item.posterTone}
                            aspectClass="h-full w-full"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-display text-sm font-semibold text-[#F4F4F5]">
                            {item.title}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-zinc-400">{item.subtitle}</p>
                          <p className="mt-1 font-mono text-[11px] tabular-nums text-[#F2B705]">
                            Resume · {item.pct}%
                          </p>
                        </div>
                      </div>
                      <div className="h-1 w-full bg-[#09090B]">
                        <div className="h-full bg-[#F2B705]" style={{ width: `${item.pct}%` }} />
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Instant Television & Video Search Strip on Home */}
            <section aria-label="Quick television search" className="border-t border-white/10 py-12">
              <div className="rounded-2xl border border-white/10 bg-[#131317] p-6 sm:p-8">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-xs font-medium tracking-wide text-[#F2B705]">
                      Television &amp; Video Search
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#F4F4F5]">
                      Find Any Show or Video From Television
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTo('tv')}
                    className="inline-flex items-center gap-1.5 self-start text-xs font-semibold text-[#F2B705] hover:underline whitespace-nowrap shrink-0"
                  >
                    <span>Open Full TV Search &amp; Guides</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <form onSubmit={handleHomeTvFormSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <div className="relative flex-1">
                    <Search
                      className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={homeTvInput}
                      onChange={(e) => setHomeTvInput(e.target.value)}
                      placeholder="Type any TV show or cartoon (e.g. Twilight Zone, Cartoon Network, I Love Lucy, SpongeBob)..."
                      aria-label="Search television shows from Home"
                      className="w-full rounded-xl border border-white/15 bg-[#09090B] py-3 pl-10 pr-4 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#F2B705] px-6 py-3 text-sm font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531] whitespace-nowrap shrink-0"
                  >
                    Search TV Now
                  </button>
                </form>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="text-xs text-zinc-500">Popular searches:</span>
                  {(
                    [
                      { label: 'Twilight Zone', q: 'twilight zone', type: 'all' },
                      { label: 'Cartoon Network', q: 'cartoon network', type: 'all' },
                      { label: 'I Love Lucy', q: 'i love lucy', type: 'tv' },
                      { label: 'SpongeBob', q: 'spongebob', type: 'all' },
                    ] as const
                  ).map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => triggerHomeTvSearch(chip.q, chip.type)}
                      className="rounded-lg border border-white/10 bg-[#09090B] px-3 py-1.5 text-xs text-zinc-300 transition-colors hover:border-[#F2B705]/50 hover:text-white whitespace-nowrap shrink-0"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Organized App Directory — Jump to Any Destination */}
            <section aria-label="App channels" className="border-t border-white/10 py-12">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium tracking-wide text-[#F2B705]">App Directory</p>
                  <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#F4F4F5]">
                    Browse by Section
                  </h2>
                </div>
                <p className="hidden text-xs text-zinc-400 sm:block">
                  Every library, TV search, fun arcade games, and community space in one tap.
                </p>
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <button
                  type="button"
                  onClick={() => {
                    setWatchSectionFilter('all');
                    navigateTo('watch');
                  }}
                  className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#131317] p-5 text-left transition-colors hover:border-[#F2B705]/50"
                >
                  <div className="flex items-center justify-between">
                    <Film className="h-5 w-5 text-[#F2B705]" aria-hidden="true" />
                    <ArrowRight
                      className="h-4 w-4 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:text-[#F2B705]"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-4">
                    <h3 className="font-display text-base font-semibold text-[#F4F4F5]">
                      Watch Library
                    </h3>
                    <p className="mt-1 text-xs text-zinc-400 tabular-nums">
                      {CARTOON_SERIES_CATALOG.length} cartoon series &amp;{' '}
                      {FEATURE_MOVIES_CATALOG.length} movies
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('tv')}
                  className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#131317] p-5 text-left transition-colors hover:border-[#F2B705]/50"
                >
                  <div className="flex items-center justify-between">
                    <Tv className="h-5 w-5 text-[#F2B705]" aria-hidden="true" />
                    <ArrowRight
                      className="h-4 w-4 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:text-[#F2B705]"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-4">
                    <h3 className="font-display text-base font-semibold text-[#F4F4F5]">
                      TV &amp; Video Search
                    </h3>
                    <p className="mt-1 text-xs text-zinc-400">
                      Search TV shows, full series &amp; watch on app
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('games')}
                  className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#131317] p-5 text-left transition-colors hover:border-[#F2B705]/50"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Gamepad2 className="h-5 w-5 text-[#F2B705]" aria-hidden="true" />
                      <BarChart3 className="h-4 w-4 text-zinc-400" aria-hidden="true" />
                    </div>
                    <ArrowRight
                      className="h-4 w-4 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:text-[#F2B705]"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-4">
                    <h3 className="font-display text-base font-semibold text-[#F4F4F5]">
                      Fun Games &amp; Charts
                    </h3>
                    <p className="mt-1 text-xs text-zinc-400">
                      Play arcade games, make your own &amp; track charts
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('community')}
                  className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#131317] p-5 text-left transition-colors hover:border-[#F2B705]/50"
                >
                  <div className="flex items-center justify-between">
                    <Users className="h-5 w-5 text-[#F2B705]" aria-hidden="true" />
                    <ArrowRight
                      className="h-4 w-4 text-zinc-500 transition-transform group-hover:translate-x-0.5 group-hover:text-[#F2B705]"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="mt-4">
                    <h3 className="font-display text-base font-semibold text-[#F4F4F5]">
                      People &amp; Play Store
                    </h3>
                    <p className="mt-1 text-xs text-zinc-400">
                      Live audience board, ratings &amp; Android setup
                    </p>
                  </div>
                </button>
              </div>
            </section>
          </>
        )}

        {/* Watchlist (shown on Home and Watch) */}
        {(activeTab === 'home' || activeTab === 'watch') &&
          (savedSeries.length > 0 || savedMovies.length > 0 || savedUserVideos.length > 0) && (
          <section className="border-t border-white/10 py-12">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-display text-xl font-semibold text-[#F4F4F5]">My Watchlist</h2>
              <span className="font-mono text-xs tabular-nums text-zinc-400">
                {savedSeries.length + savedMovies.length + savedUserVideos.length} Saved
              </span>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {savedSeries.map((series) => (
                <button
                  key={series.id}
                  type="button"
                  onClick={() => playSeriesEpisode(series, series.seasons[0].episodes[0])}
                  className="group flex items-center gap-3 rounded-xl border border-white/10 bg-[#131317] p-3 text-left transition-colors hover:border-[#F2B705]/50"
                >
                  <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg">
                    <PosterArtwork
                      title={series.title}
                      subtitle={series.studio}
                      year={series.years}
                      imageUrl={series.imageUrl}
                      accentColor={series.posterAccent}
                      toneColor={series.posterTone}
                      aspectClass="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-semibold text-[#F4F4F5]">
                      {series.title}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-400">Cartoon Series</p>
                  </div>
                </button>
              ))}

              {savedMovies.map((movie) => (
                <button
                  key={movie.id}
                  type="button"
                  onClick={() => handleOpenMovie(movie)}
                  className="group flex items-center gap-3 rounded-xl border border-white/10 bg-[#131317] p-3 text-left transition-colors hover:border-[#F2B705]/50"
                >
                  <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg">
                    <PosterArtwork
                      title={movie.title}
                      subtitle={movie.director}
                      year={movie.year}
                      imageUrl={movie.imageUrl}
                      accentColor={movie.posterAccent}
                      toneColor={movie.posterTone}
                      aspectClass="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-semibold text-[#F4F4F5]">
                      {movie.title}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-400 tabular-nums">
                      {movie.year} · {formatRuntime(movie.durationSeconds)}
                    </p>
                  </div>
                </button>
              ))}

              {savedUserVideos.map((video) => (
                <button
                  key={video.id}
                  type="button"
                  onClick={() =>
                    playDynamicItem(
                      {
                        id: video.id,
                        title: video.title,
                        year: video.year,
                        creator: `${video.creator} · ${video.category}`,
                        description: video.description,
                        durationSeconds: 0,
                        mp4Url: video.mp4Url,
                        embedUrl: video.embedUrl || '',
                        kind: 'archive',
                      },
                      'Viewer Video'
                    )
                  }
                  className="group flex items-center gap-3 rounded-xl border border-white/10 bg-[#131317] p-3 text-left transition-colors hover:border-[#F2B705]/50"
                >
                  <div className="h-14 w-20 shrink-0 overflow-hidden rounded-lg">
                    <PosterArtwork
                      title={video.title}
                      subtitle={video.creator}
                      year={video.year}
                      accentColor={video.posterAccent}
                      toneColor={video.posterTone}
                      aspectClass="h-full w-full"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-semibold text-[#F4F4F5]">
                      {video.title}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-400 tabular-nums">
                      {video.category} · By {video.creator}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Featured Highlights on Home */}
        {activeTab === 'home' && (
          <>
            <section className="border-t border-white/10 py-14">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-medium tracking-wide text-[#F2B705]">
                    Featured Cartoon Series
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#F4F4F5]">
                    Start Watching Free Episodes
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setWatchSectionFilter('cartoons');
                    navigateTo('watch');
                  }}
                  className="inline-flex items-center gap-1.5 self-start text-xs font-semibold text-[#F2B705] hover:underline whitespace-nowrap shrink-0"
                >
                  <span>Browse All Seasons</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {CARTOON_SERIES_CATALOG.map((series) => {
                  const epCount = series.seasons.reduce((acc, s) => acc + s.episodes.length, 0);
                  return (
                    <article
                      key={series.id}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#131317] transition-colors hover:border-white/25"
                    >
                      <PosterArtwork
                        title={series.title}
                        subtitle={series.studio}
                        year={series.years}
                        imageUrl={series.imageUrl}
                        accentColor={series.posterAccent}
                        toneColor={series.posterTone}
                      />
                      <div className="flex flex-1 flex-col justify-between p-4">
                        <div>
                          <p className="text-xs text-zinc-400 tabular-nums">
                            {series.seasons.length} Seasons · {epCount} Episodes
                          </p>
                          <h3 className="mt-1 font-display text-base font-semibold text-[#F4F4F5] line-clamp-1">
                            {series.title}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => playSeriesEpisode(series, series.seasons[0].episodes[0])}
                          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#F2B705] hover:text-[#09090B]"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" />
                          <span>Watch S1 E1</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Free Feature Movies Tonight */}
            <section className="border-t border-white/10 py-14">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-medium tracking-wide text-[#F2B705]">
                    No Passcode Needed
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#F4F4F5]">
                    Free Feature Movies Tonight
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setWatchSectionFilter('movies');
                    navigateTo('watch', 'movies');
                  }}
                  className="inline-flex items-center gap-1.5 self-start text-xs font-semibold text-[#F2B705] hover:underline whitespace-nowrap shrink-0"
                >
                  <span>See All {FEATURE_MOVIES_CATALOG.length} Movies</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {freeMoviesShowcase.map((movie) => (
                  <article
                    key={movie.id}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#131317] transition-colors hover:border-white/25"
                  >
                    <PosterArtwork
                      title={movie.title}
                      subtitle={movie.director}
                      year={movie.year}
                      imageUrl={movie.imageUrl}
                      accentColor={movie.posterAccent}
                      toneColor={movie.posterTone}
                    />
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <p className="text-xs text-zinc-400 tabular-nums">
                          {movie.year} · {formatRuntime(movie.durationSeconds)} · Free
                        </p>
                        <h3 className="mt-1 font-display text-base font-semibold text-[#F4F4F5] line-clamp-1">
                          {movie.title}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenMovie(movie)}
                        className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#F2B705] hover:text-[#09090B]"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>Watch Free</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>

            {/* Viewer Uploads & Shared Videos Preview */}
            <CommunityVideosSection
              videos={userVideos}
              loading={loadingUserVideos}
              onPlayVideo={(item) => playDynamicItem(item, 'Viewer Video')}
              onVideosUpdated={setUserVideos}
              onActivityTracked={bumpUsageRefresh}
              savedIds={savedIds}
              onToggleSave={handleToggleSave}
              videoStatsMap={videoStatsMap}
              sectionId="home-community-videos"
              limit={4}
              compactHeader
              onViewAll={() => navigateTo('watch', 'community-videos')}
            />

            {/* Automated Monthly Edition Showcase */}
            {monthlyEdition && (
              <section id="monthly-edition" className="border-t border-white/10 py-14">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-[#F2B705]">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        Monthly Edition · {monthlyEdition.monthLabel} · Auto-Updates Monthly
                      </span>
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#F4F4F5] sm:text-3xl">
                      {monthlyEdition.themeTitle}
                    </h2>
                    <p className="mt-1 text-xs text-zinc-400 tabular-nums">
                      Freshly curated selection every 1st of the month · Next refresh:{' '}
                      {monthlyEdition.nextUpdateLabel}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={loadingMonthly}
                    onClick={() => loadMonthlyEdition(true)}
                    className="inline-flex items-center gap-1.5 self-start rounded-xl border border-white/15 bg-[#131317] px-4 py-2 text-xs font-semibold text-zinc-200 transition-colors hover:border-[#F2B705]/50 hover:text-white disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loadingMonthly ? 'animate-spin' : ''}`} />
                    <span>{loadingMonthly ? 'Updating...' : 'Refresh Monthly Picks'}</span>
                  </button>
                </div>

                {monthlyError && <p className="mt-3 text-xs text-rose-400">{monthlyError}</p>}

                {monthlyEdition.items.length === 0 ? (
                  <div className="mt-6 rounded-2xl border border-white/10 bg-[#131317] p-6 text-xs text-zinc-400">
                    Monthly showcase picks are loading from the archive. Click Refresh Monthly Picks
                    or search any show in TV &amp; Video Search.
                  </div>
                ) : (
                  <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {monthlyEdition.items.map((pick, idx) => {
                      const accents = ['#F2B705', '#38BDF8', '#FB7185', '#34D399'];
                      const tones = ['#18181B', '#0F172A', '#1F1219', '#0D211B'];
                      const isResolving = resolvingMonthlyId === pick.id;

                      return (
                        <article
                          key={pick.id}
                          className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#131317] transition-colors hover:border-white/25"
                        >
                          <PosterArtwork
                            title={pick.title}
                            subtitle={pick.creator}
                            year={pick.year}
                            accentColor={accents[idx % accents.length]}
                            toneColor={tones[idx % tones.length]}
                          />
                          <div className="flex flex-1 flex-col justify-between p-4">
                            <div>
                              <p className="text-xs text-zinc-400 tabular-nums line-clamp-1">
                                {pick.year} · {pick.creator}
                              </p>
                              <h3 className="mt-1 font-display text-base font-semibold text-[#F4F4F5] line-clamp-1">
                                {pick.title}
                              </h3>
                              {pick.description && (
                                <p className="mt-1 text-xs leading-relaxed text-zinc-400 line-clamp-2">
                                  {pick.description}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              disabled={isResolving}
                              onClick={() => handlePlayMonthlyItem(pick)}
                              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#F2B705] hover:text-[#09090B] disabled:opacity-50"
                            >
                              <Play className="h-3.5 w-3.5 fill-current" />
                              <span>{isResolving ? 'Loading Stream...' : 'Stream Free'}</span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* Fun Games Spotlight on Home */}
            <section aria-label="Fun games spotlight" className="border-t border-white/10 py-14">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-medium tracking-wide text-[#F2B705]">
                    MyReel Arcade · Play Free
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#F4F4F5]">
                    Play Fun Games on MyReel
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('games')}
                  className="inline-flex items-center gap-1.5 self-start text-xs font-semibold text-[#F2B705] hover:underline whitespace-nowrap shrink-0"
                >
                  <span>Open Full Games Arcade</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {(
                  [
                    {
                      id: 'sonic',
                      title: 'Sonic & Friends vs. Shadow',
                      subtitle: 'Rescue All 7 Friends · Boss Fight',
                      desc: 'Speed through 3 zones to free Tails, Knuckles, Amy, Cream, Rouge, Blaze & Silver, then defeat Shadow!',
                    },
                    {
                      id: 'strongman',
                      title: 'Strongman Rescue',
                      subtitle: '20 Levels · Save 10 People',
                      desc: 'Play as the Strong Man, leap across platforms, shatter hazards, and rescue 10 people in every stage across 20 levels.',
                    },
                    {
                      id: 'fighter25',
                      title: 'Arena 25 Fighters',
                      subtitle: '25 Characters · 10 Levels',
                      desc: 'Choose from 25 unique fighters and battle tournament challengers across 10 knockout levels to become Champion.',
                    },
                    {
                      id: 'runner',
                      title: 'Sprint Runner',
                      subtitle: '5 Levels · 10 Chapters Each',
                      desc: 'Dash through 5 escalating worlds where completing all 10 chapters passes the level and unlocks the next.',
                    },
                    {
                      id: 'popular',
                      title: 'Popular Current Games',
                      subtitle: 'Block Blast, Royale, Craft & More',
                      desc: 'Play Block Blast Deluxe, Victory Zone Royale, Block Craft & Obby, and Crewmate Task Dash right inside MyReel.',
                    },
                    {
                      id: 'custom',
                      title: 'Make Your Own Game',
                      subtitle: 'HTML5, Quiz Maker & Web Links',
                      desc: 'Build and publish your own custom games directly inside MyReel or test live starter arcade templates.',
                    },
                  ] as const
                ).map((game) => (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => openMiniGame(game.id)}
                    className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#131317] p-6 text-left transition-colors hover:border-[#F2B705]/50"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono text-[#F2B705]">{game.subtitle}</span>
                        <Gamepad2 className="h-4 w-4 text-zinc-400 group-hover:text-[#F2B705]" />
                      </div>
                      <h3 className="mt-2 font-display text-lg font-semibold text-[#F4F4F5]">
                        {game.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{game.desc}</p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#F2B705]">
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>Open Game</span>
                    </span>
                  </button>
                ))}
              </div>
            </section>

            {/* Real Audience Pulse & Invite Friends */}
            <section className="border-t border-white/10 py-14">
              <div className="grid gap-6 rounded-2xl border border-white/10 bg-[#131317] p-6 sm:p-8 lg:grid-cols-12">
                <div className="flex flex-col justify-between lg:col-span-6">
                  <div>
                    <p className="text-xs font-medium tracking-wide text-[#F2B705]">
                      Live Community · Real Viewers
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#F4F4F5]">
                      Watch Together &amp; Share MyReel
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                      {homeCommunity.totalPeople > 0
                        ? `${homeCommunity.totalPeople} ${
                            homeCommunity.totalPeople === 1 ? 'person has' : 'people have'
                          } already tuned in across ${homeCommunity.totalVideoPlays} total video plays.`
                        : 'Jump into a cartoon or movie and share MyReel with friends so everyone can watch together.'}
                    </p>

                    <div className="mt-5 grid grid-cols-3 gap-3 border-t border-white/10 pt-5 tabular-nums">
                      <div>
                        <p className="font-mono text-xl font-semibold text-[#F4F4F5]">
                          {homeCommunity.totalPeople}
                        </p>
                        <p className="text-xs text-zinc-400">Viewers</p>
                      </div>
                      <div>
                        <p className="font-mono text-xl font-semibold text-[#F4F4F5]">
                          {homeCommunity.totalVideoPlays}
                        </p>
                        <p className="text-xs text-zinc-400">Plays</p>
                      </div>
                      <div>
                        <p className="flex items-center gap-1 font-mono text-xl font-semibold text-[#F4F4F5]">
                          <span>
                            {homeCommunity.totalReviews > 0
                              ? homeCommunity.averageRating.toFixed(1)
                              : 'New'}
                          </span>
                          <Star className="h-3.5 w-3.5 fill-[#F2B705] text-[#F2B705]" />
                        </p>
                        <p className="text-xs text-zinc-400">
                          {homeCommunity.totalReviews}{' '}
                          {homeCommunity.totalReviews === 1 ? 'Review' : 'Reviews'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handleSharePublicApp}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#F2B705] px-5 py-2.5 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531] whitespace-nowrap shrink-0"
                    >
                      {copiedPublicUrl ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Share2 className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {copiedPublicUrl ? 'Link Copied — Send to Friends!' : 'Invite Friends'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('community', 'play-store')}
                      className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-[#09090B] px-4 py-2.5 text-xs font-medium text-zinc-200 transition-colors hover:border-[#F2B705]/50 hover:text-white whitespace-nowrap shrink-0"
                    >
                      <span>Rate App &amp; See Viewers</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-col justify-center gap-3 lg:col-span-6">
                  {homeCommunity.recentReviews.length === 0 ? (
                    <div className="rounded-xl border border-white/10 bg-[#09090B]/70 p-6">
                      <p className="font-display text-base font-semibold text-[#F4F4F5]">
                        Be the First to Leave a Review
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                        Tell newcomers which cartoon series or classic feature film you liked most
                        on MyReel. Your review appears right here and in the Play Store section.
                      </p>
                    </div>
                  ) : (
                    homeCommunity.recentReviews.map((rev) => (
                      <article
                        key={rev.id}
                        className="rounded-xl border border-white/10 bg-[#09090B]/70 p-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-sm font-semibold text-[#F4F4F5]">
                            {rev.author}
                          </span>
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`h-3 w-3 ${
                                  s <= rev.rating
                                    ? 'fill-[#F2B705] text-[#F2B705]'
                                    : 'text-zinc-700'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-zinc-300 line-clamp-2">
                          {rev.comment}
                        </p>
                      </article>
                    ))
                  )}
                </div>
              </div>
            </section>
          </>
        )}

        {/* Watch Library Header & Filter */}
        {activeTab === 'watch' && (
          <section className="pt-10 pb-8">
            <div className="flex flex-col gap-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                <div>
                  <p className="text-xs font-medium tracking-wide text-[#F2B705]">
                    MyReel Screening Library
                  </p>
                  <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#F4F4F5]">
                    Cartoons by Season &amp; Feature Movies
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-start">
                  <button
                    type="button"
                    onClick={() => {
                      document
                        .getElementById('community-videos')
                        ?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#F2B705] px-3.5 py-2 text-xs font-semibold text-[#09090B] transition-colors hover:bg-[#F5C531] whitespace-nowrap shrink-0"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Video</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSurpriseMe}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#F2B705]/40 bg-[#F2B705]/10 px-3.5 py-2 text-xs font-semibold text-[#F2B705] transition-colors hover:bg-[#F2B705] hover:text-[#09090B] whitespace-nowrap shrink-0"
                  >
                    <Shuffle className="h-3.5 w-3.5" />
                    <span>Surprise Me</span>
                  </button>

                  <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#131317] p-1">
                    {(
                      [
                        { id: 'all', label: 'All Library' },
                        { id: 'cartoons', label: 'Cartoons Only' },
                        { id: 'movies', label: 'Movies Only' },
                      ] as const
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setWatchSectionFilter(item.id)}
                        className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          watchSectionFilter === item.id
                            ? 'bg-[#F2B705] text-[#09090B]'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={watchQuery}
                    onChange={(e) => setWatchQuery(e.target.value)}
                    placeholder="Filter cartoons and movies by title, director, studio, or year..."
                    aria-label="Filter watch library"
                    className="w-full rounded-xl border border-white/15 bg-[#131317] py-2.5 pl-10 pr-4 text-sm text-[#F4F4F5] placeholder:text-zinc-500 focus:border-[#F2B705] focus:outline-none"
                  />
                </div>
                {watchQuery && (
                  <button
                    type="button"
                    onClick={() => setWatchQuery('')}
                    className="self-start rounded-xl border border-white/15 bg-[#131317] px-4 py-2.5 text-xs font-medium text-zinc-300 transition-colors hover:text-white whitespace-nowrap shrink-0 sm:self-auto"
                  >
                    Clear Search
                  </button>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Cartoon Series Section with Season 1 & Season 2 */}
        {activeTab === 'watch' &&
          (watchSectionFilter === 'all' || watchSectionFilter === 'cartoons') && (
        <section id="cartoons" className="border-t border-white/10 py-14">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#F2B705]">
                Animated Series · Direct Stream
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#F4F4F5] sm:text-3xl">
                Real Cartoons by Season
              </h2>
            </div>
            <p className="text-sm text-zinc-400">
              Select a series below to switch between Season 1 and Season 2 episodes.
            </p>
          </div>

          {filteredCartoons.length === 0 ? (
            <div className="mt-8 flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#131317] p-6 text-sm text-zinc-400">
              <span>No cartoon series matched &ldquo;{watchQuery}&rdquo;.</span>
              <button
                type="button"
                onClick={() => setWatchQuery('')}
                className="text-xs font-semibold text-[#F2B705] hover:underline whitespace-nowrap shrink-0"
              >
                Show All Series
              </button>
            </div>
          ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {filteredCartoons.map((series) => {
              const selected = series.id === activeSeries.id;
              const isSaved = savedIds.includes(series.id);
              const totalEpCount = series.seasons.reduce(
                (acc, season) => acc + season.episodes.length,
                0
              );

              return (
                <article
                  key={series.id}
                  className={`group flex flex-col overflow-hidden rounded-2xl border transition-colors ${
                    selected
                      ? 'border-[#F2B705] bg-[#16161C]'
                      : 'border-white/10 bg-[#131317] hover:border-white/25'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedSeriesId(series.id)}
                    className="text-left focus-visible:outline-none"
                  >
                    <PosterArtwork
                      title={series.title}
                      subtitle={series.studio}
                      year={series.years}
                      imageUrl={series.imageUrl}
                      accentColor={series.posterAccent}
                      toneColor={series.posterTone}
                    />
                  </button>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 tabular-nums">
                        <span>{series.seasons.length} Seasons</span>
                        <span aria-hidden="true">·</span>
                        <span>{totalEpCount} Episodes</span>
                        {videoStatsMap[series.id] && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-[#F2B705]">
                              <Star className="h-3 w-3 fill-[#F2B705]" />
                              <span>{videoStatsMap[series.id].averageRating.toFixed(1)}</span>
                              <span className="text-zinc-500">
                                ({videoStatsMap[series.id].commentCount})
                              </span>
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="mt-1.5 font-display text-lg font-semibold text-[#F4F4F5]">
                        {series.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-zinc-400 line-clamp-2">
                        {series.synopsis}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedSeriesId(series.id)}
                        className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                          selected
                            ? 'bg-[#F2B705] text-[#09090B]'
                            : 'bg-white/10 text-white hover:bg-white/20'
                        }`}
                      >
                        {selected ? 'Viewing Seasons' : 'View Seasons'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleSave(series.id)}
                        aria-label={isSaved ? 'Remove from My List' : 'Add to My List'}
                        className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors shrink-0 ${
                          isSaved
                            ? 'border-[#F2B705]/50 bg-[#F2B705]/15 text-[#F2B705]'
                            : 'border-white/15 bg-white/5 text-zinc-300 hover:bg-white/10'
                        }`}
                      >
                        {isSaved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          )}

          {/* Selected Series Season & Episode Roster */}
          <div className="mt-8 rounded-2xl border border-white/10 bg-[#131317] p-6">
            <div className="flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs text-zinc-400">
                  <Tv className="h-3.5 w-3.5 text-[#F2B705]" aria-hidden="true" />
                  <span>{activeSeries.studio}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeSeries.genre}</span>
                </div>
                <h3 className="mt-1 font-display text-xl font-semibold text-[#F4F4F5]">
                  {activeSeries.title} — {activeSeason.label}
                </h3>
              </div>

              <div className="flex items-center gap-1 rounded-lg bg-[#09090B] p-1 border border-white/10 self-start">
                {activeSeries.seasons.map((season) => (
                  <button
                    key={season.seasonNumber}
                    type="button"
                    onClick={() =>
                      setSelectedSeasonMap((prev) => ({
                        ...prev,
                        [activeSeries.id]: season.seasonNumber,
                      }))
                    }
                    className={`rounded-md px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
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

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              {activeSeason.episodes.map((ep) => {
                const savedProgress = progressMap[ep.id];
                const pct =
                  savedProgress && savedProgress.duration > 0
                    ? Math.min(100, Math.round((savedProgress.currentTime / savedProgress.duration) * 100))
                    : 0;

                return (
                  <div
                    key={ep.id}
                    className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#09090B]/70 p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums text-zinc-400">
                        <span>
                          Season {ep.season} · Episode {ep.episode}
                        </span>
                        <span>
                          {ep.year} · {formatRuntime(ep.durationSeconds)}
                        </span>
                      </div>
                      <h4 className="mt-1.5 font-display text-base font-semibold text-[#F4F4F5]">
                        {ep.title}
                      </h4>
                      <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                        {ep.synopsis}
                      </p>
                    </div>

                    <div className="mt-4">
                      {pct > 0 && (
                        <div className="mb-3 h-1 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full bg-[#F2B705]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => playSeriesEpisode(activeSeries, ep)}
                        className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#F2B705] hover:text-[#09090B]"
                      >
                        <Play className="h-3.5 w-3.5 fill-current" />
                        <span>{pct > 0 ? `Resume (${pct}%)` : 'Watch Episode'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
        )}

        {/* Feature Movies Catalog */}
        {activeTab === 'watch' &&
          (watchSectionFilter === 'all' || watchSectionFilter === 'movies') && (
        <section id="movies" className="border-t border-white/10 py-14">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-medium tracking-wide text-[#F2B705]">
                Full-Length Feature Cinema
              </p>
              <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#F4F4F5] sm:text-3xl">
                Real Classic &amp; Animated Feature Movies
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {!vipUnlocked && (
                <button
                  type="button"
                  onClick={() => {
                    setPendingVipMovie(null);
                    setVipModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#F2B705]/40 bg-[#F2B705]/10 px-3 py-2 text-xs font-semibold text-[#F2B705] transition-colors hover:bg-[#F2B705]/20 whitespace-nowrap shrink-0"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Unlock VIP</span>
                </button>
              )}

              <div className="flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#131317] p-1 self-start">
                {(
                  ['All', 'VIP', 'Comedy', 'Mystery & Horror', 'Adventure', 'Animated Feature'] as const
                ).map((genre) => (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => setMovieGenre(genre)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      movieGenre === genre
                        ? 'bg-[#F2B705] text-[#09090B]'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {genre === 'VIP' ? 'VIP Selection' : genre}
                  </button>
                ))}
              </div>

              <select
                value={movieSort}
                onChange={(e) => setMovieSort(e.target.value as MovieSortOption)}
                aria-label="Sort movies"
                className="rounded-lg border border-white/15 bg-[#131317] px-3 py-2 text-xs font-medium text-zinc-200 focus:border-[#F2B705] focus:outline-none"
              >
                <option value="featured">Sort: Featured</option>
                <option value="rated">Sort: Top Rated</option>
                <option value="shortest">Sort: Shortest</option>
                <option value="classic">Sort: Oldest First</option>
              </select>
            </div>
          </div>

          {filteredMovies.length === 0 ? (
            <div className="mt-8 flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#131317] p-6 text-sm text-zinc-400">
              <span>No movies matched your active search or genre filter.</span>
              <button
                type="button"
                onClick={() => {
                  setWatchQuery('');
                  setMovieGenre('All');
                }}
                className="text-xs font-semibold text-[#F2B705] hover:underline whitespace-nowrap shrink-0"
              >
                Reset Filters
              </button>
            </div>
          ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {filteredMovies.map((movie) => {
              const isSaved = savedIds.includes(movie.id);
              const isVipLocked = Boolean(movie.vip && !vipUnlocked);
              const savedProgress = progressMap[movie.id];
              const pct =
                savedProgress && savedProgress.duration > 0
                  ? Math.min(100, Math.round((savedProgress.currentTime / savedProgress.duration) * 100))
                  : 0;

              return (
                <article
                  key={movie.id}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#131317] transition-colors hover:border-white/25"
                >
                  <PosterArtwork
                    title={movie.title}
                    subtitle={movie.director}
                    year={movie.year}
                    imageUrl={movie.imageUrl}
                    accentColor={movie.posterAccent}
                    toneColor={movie.posterTone}
                  />

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400 tabular-nums">
                        {movie.vip && (
                          <>
                            <span className="font-semibold text-[#F2B705]">
                              {vipUnlocked ? 'VIP' : 'VIP Locked'}
                            </span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span>{movie.year}</span>
                        <span aria-hidden="true">·</span>
                        <span>{movie.genre}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRuntime(movie.durationSeconds)}</span>
                        {videoStatsMap[movie.id] && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-[#F2B705]">
                              <Star className="h-3 w-3 fill-[#F2B705]" />
                              <span>{videoStatsMap[movie.id].averageRating.toFixed(1)}</span>
                              <span className="text-zinc-500">
                                ({videoStatsMap[movie.id].commentCount})
                              </span>
                            </span>
                          </>
                        )}
                      </div>
                      <h3 className="mt-1.5 font-display text-lg font-semibold text-[#F4F4F5]">
                        {movie.title}
                      </h3>
                      <p className="mt-1 text-xs text-zinc-500">Directed by {movie.director}</p>
                      <p className="mt-2 text-xs leading-relaxed text-zinc-400 line-clamp-3">
                        {movie.synopsis}
                      </p>
                    </div>

                    <div className="mt-5">
                      {pct > 0 && (
                        <div className="mb-3 h-1 w-full overflow-hidden rounded-full bg-white/10">
                          <div className="h-full bg-[#F2B705]" style={{ width: `${pct}%` }} />
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenMovie(movie)}
                          className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                            isVipLocked
                              ? 'border border-[#F2B705]/40 bg-[#F2B705]/15 text-[#F2B705] hover:bg-[#F2B705] hover:text-[#09090B]'
                              : 'bg-[#F2B705] text-[#09090B] hover:bg-[#F5C531]'
                          }`}
                        >
                          {isVipLocked ? (
                            <Lock className="h-3.5 w-3.5" />
                          ) : (
                            <Play className="h-3.5 w-3.5 fill-current" />
                          )}
                          <span>
                            {isVipLocked
                              ? 'Unlock VIP'
                              : pct > 0
                                ? `Resume (${pct}%)`
                                : 'Watch Movie'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleSave(movie.id)}
                          aria-label={isSaved ? 'Remove from My List' : 'Add to My List'}
                          className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border transition-colors shrink-0 ${
                            isSaved
                              ? 'border-[#F2B705]/50 bg-[#F2B705]/15 text-[#F2B705]'
                              : 'border-white/15 bg-white/5 text-zinc-300 hover:bg-white/10'
                          }`}
                        >
                          {isSaved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          )}
        </section>
        )}

        {/* Community Videos Section on Watch Tab */}
        {activeTab === 'watch' && (
          <CommunityVideosSection
            videos={userVideos}
            loading={loadingUserVideos}
            onPlayVideo={(item) => playDynamicItem(item, 'Viewer Video')}
            onVideosUpdated={setUserVideos}
            onActivityTracked={bumpUsageRefresh}
            savedIds={savedIds}
            onToggleSave={handleToggleSave}
            videoStatsMap={videoStatsMap}
            sectionId="community-videos"
          />
        )}

        {/* TV & Search Destination */}
        {activeTab === 'tv' && (
          <>
            <section className="pt-10 pb-2">
              <p className="text-xs font-medium tracking-wide text-[#F2B705]">
                Television &amp; Video Discovery
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#F4F4F5]">
                Search Television Videos &amp; Episode Guides
              </h1>
            </section>

            <ArchiveSearchSection
              initialQuery={tvSearchPreset?.query}
              initialType={tvSearchPreset?.type}
              searchTriggerKey={tvSearchPreset?.key}
              onPlayArchiveItem={(item) => playDynamicItem(item, 'TV & Video Search')}
              onActivityTracked={bumpUsageRefresh}
            />

            <SeriesExplorer
              watchedGuideEpisodes={watchedGuideEpisodes}
              onToggleWatchedEpisode={handleToggleWatchedGuide}
              onJumpToFreeSuperman={playFeatured}
              onPlayDynamicItem={(item, detailLabel) =>
                playDynamicItem(item, detailLabel || 'Full Series Watch')
              }
              onSearchTvVideo={(q) => triggerHomeTvSearch(q, 'all')}
              onActivityTracked={bumpUsageRefresh}
            />
          </>
        )}

        {/* Fun Games & Charts Destination */}
        {activeTab === 'games' && (
          <>
            <section className="pt-10 pb-2">
              <p className="text-xs font-medium tracking-wide text-[#F2B705]">
                Arcade &amp; Library Progress
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#F4F4F5]">
                Fun Games &amp; Watch Charts
              </h1>
            </section>

            <FunGamesArcade
              selectedGame={gamePreset.id}
              selectTriggerKey={gamePreset.key}
              onActivityTracked={bumpUsageRefresh}
            />

            <CatalogChartBox
              progressMap={progressMap}
              savedIds={savedIds}
              watchedGuideEpisodes={watchedGuideEpisodes}
            />
          </>
        )}

        {/* Community & Google Play Store Destination */}
        {activeTab === 'community' && (
          <>
            <section className="pt-10 pb-2">
              <p className="text-xs font-medium tracking-wide text-[#F2B705]">
                Audience &amp; Storefront
              </p>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#F4F4F5]">
                Live Audience Activity &amp; Play Store Reviews
              </h1>
            </section>

            <CommunityUsageBoard refreshSignal={usageRefreshSignal} />

            <PlayStoreReviewsSection onReviewSubmitted={bumpUsageRefresh} />
          </>
        )}
      </main>

      <footer className="border-t border-white/10 bg-[#09090B] py-12">
        <div className="mx-auto max-w-[1280px] px-6 text-xs text-zinc-400">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3">
              <MyReelLogo size="md" />
              <p className="max-w-xs leading-relaxed text-zinc-400">
                Curated animation seasons, feature cinema, live television archive search, creator
                uploads, and original arcade games.
              </p>
              <p className="font-mono text-[11px] text-zinc-500">
                Rated 4+ · Family Friendly Streaming
              </p>
            </div>

            <div>
              <p className="font-display text-sm font-semibold text-[#F4F4F5]">Library</p>
              <ul className="mt-3 space-y-2">
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTo('home')}
                    className="hover:text-[#F2B705] transition-colors"
                  >
                    Home Screening Room
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setWatchSectionFilter('cartoons');
                      navigateTo('watch', 'cartoons');
                    }}
                    className="hover:text-[#F2B705] transition-colors"
                  >
                    Cartoon Seasons
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      setWatchSectionFilter('movies');
                      navigateTo('watch', 'movies');
                    }}
                    className="hover:text-[#F2B705] transition-colors"
                  >
                    Feature Movies &amp; VIP
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTo('watch', 'community-videos')}
                    className="hover:text-[#F2B705] transition-colors"
                  >
                    Viewer Videos
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-display text-sm font-semibold text-[#F4F4F5]">Explore &amp; Play</p>
              <ul className="mt-3 space-y-2">
                <li>
                  <button
                    type="button"
                    onClick={() => navigateTo('tv')}
                    className="hover:text-[#F2B705] transition-colors"
                  >
                    TV &amp; Video Search
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openMiniGame('sonic')}
                    className="hover:text-[#F2B705] transition-colors"
                  >
                    Sonic &amp; Friends vs. Shadow
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openMiniGame('strongman')}
                    className="hover:text-[#F2B705] transition-colors"
                  >
                    Strongman Rescue (20 Levels)
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openMiniGame('fighter25')}
                    className="hover:text-[#F2B705] transition-colors"
                  >
                    Arena 25 Fighters (10 Levels)
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openMiniGame('runner')}
                    className="hover:text-[#F2B705] transition-colors"
                  >
                    Sprint Runner (5 Levels)
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openMiniGame('popular')}
                    className="hover:text-[#F2B705] transition-colors"
                  >
                    Popular Current Games
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openMiniGame('custom')}
                    className="hover:text-[#F2B705] transition-colors"
                  >
                    Make Your Own Game
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-display text-sm font-semibold text-[#F4F4F5]">Platform</p>
              <div className="mt-3 flex flex-col items-start gap-2.5">
                <button
                  type="button"
                  onClick={() => navigateTo('community')}
                  className="hover:text-[#F2B705] transition-colors"
                >
                  People &amp; Play Store Reviews
                </button>
                <button
                  type="button"
                  onClick={openWebsite}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#131317] px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-[#F2B705]/50 hover:text-white whitespace-nowrap shrink-0"
                >
                  <Globe className="h-3.5 w-3.5 text-[#F2B705]" />
                  <span>MyReel Website</span>
                </button>
                <button
                  type="button"
                  onClick={handleLock}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#131317] px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-[#F2B705]/50 hover:text-white whitespace-nowrap shrink-0"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Lock Session</span>
                </button>
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-6 text-[11px] text-zinc-500 sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} MyReel Entertainment. All rights reserved.</p>
            <p>
              Public-domain streams via Internet Archive · Series guides via TVMaze.
            </p>
          </div>
        </div>
      </footer>

      <MobileTabBar activeTab={activeTab} onSelectTab={(tab) => navigateTo(tab)} />

      <VideoTheaterModal
        playback={playback}
        onClose={() => setPlayback(null)}
        onSelectEpisode={playSeriesEpisode}
        savedIds={savedIds}
        onToggleSave={handleToggleSave}
        onProgressUpdate={handleProgressUpdate}
        getSavedTime={getSavedTime}
        onVideoFeedbackSubmitted={() => {
          loadVideoStats();
          bumpUsageRefresh();
        }}
      />

      <VipPasscodeModal
        open={vipModalOpen}
        movieTitle={pendingVipMovie?.title}
        onClose={() => {
          setVipModalOpen(false);
          setPendingVipMovie(null);
        }}
        onUnlock={handleVipUnlockSuccess}
      />

      <OfflineIndicator />
    </div>
  );
}
