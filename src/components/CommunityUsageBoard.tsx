import { useCallback, useEffect, useState } from 'react';
import { Activity, Monitor, Play, RefreshCw, Smartphone, Users } from 'lucide-react';

export interface ActivityVisitorItem {
  visitorId: string;
  label: string;
  deviceType: string;
  firstSeen: string;
  lastSeen: string;
  lastAction: string;
  lastTitle?: string;
  totalPlays: number;
  isOnlineNow: boolean;
}

export interface ActivityEventItem {
  id: string;
  visitorLabel: string;
  action: string;
  targetTitle?: string;
  detail?: string;
  deviceType: string;
  createdAt: string;
}

export interface TopWatchedItem {
  id: string;
  title: string;
  plays: number;
  lastPlayedAt: string;
}

export interface ActivitySummaryResponse {
  totalPeople: number;
  activeNowCount: number;
  totalVideoPlays: number;
  totalAppReviews: number;
  totalVideoComments: number;
  totalSearches: number;
  totalAiClips: number;
  totalGamesPlayed?: number;
  deviceBreakdown: {
    Desktop: number;
    Mobile: number;
    'Installed PWA': number;
  };
  topWatched: TopWatchedItem[];
  recentVisitors: ActivityVisitorItem[];
  recentEvents: ActivityEventItem[];
}

interface CommunityUsageBoardProps {
  refreshSignal?: number;
}

function formatActionLabel(action: string): string {
  switch (action) {
    case 'app_open':
      return 'Opened MyReel';
    case 'play_video':
      return 'Watched';
    case 'search_archive':
      return 'Searched TV & Video';
    case 'explore_series':
      return 'Browsed Series';
    case 'generate_ai_video':
      return 'Generated AI Clip';
    case 'unlock_vip':
      return 'Unlocked VIP Selection';
    case 'rate_app':
      return 'Rated App';
    case 'comment_video':
      return 'Commented on';
    case 'add_video':
      return 'Shared a Video';
    case 'play_game':
      return 'Played Game';
    case 'create_game':
      return 'Published a Game';
    default:
      return 'Active';
  }
}

function formatRelativeTime(iso: string): string {
  try {
    const diffSec = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
    if (diffSec < 45) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return `${Math.floor(diffSec / 86400)}d ago`;
  } catch {
    return '';
  }
}

export function CommunityUsageBoard({ refreshSignal = 0 }: CommunityUsageBoardProps) {
  const [summary, setSummary] = useState<ActivitySummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadSummary = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const res = await fetch('/api/activity/summary');
      if (!res.ok) return;
      const json = (await res.json()) as ActivitySummaryResponse;
      setSummary(json);
    } catch {
      // ignore transient errors
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadSummary(false);
  }, [loadSummary, refreshSignal]);

  useEffect(() => {
    const timer = setInterval(() => {
      loadSummary(false);
    }, 15000);
    return () => clearInterval(timer);
  }, [loadSummary]);

  const data: ActivitySummaryResponse = summary ?? {
    totalPeople: 0,
    activeNowCount: 0,
    totalVideoPlays: 0,
    totalAppReviews: 0,
    totalVideoComments: 0,
    totalSearches: 0,
    totalAiClips: 0,
    totalGamesPlayed: 0,
    deviceBreakdown: { Desktop: 0, Mobile: 0, 'Installed PWA': 0 },
    topWatched: [],
    recentVisitors: [],
    recentEvents: [],
  };

  const totalFeedback = data.totalAppReviews + data.totalVideoComments;
  const maxPlays = Math.max(...data.topWatched.map((t) => t.plays), 1);
  const totalDevices = Math.max(
    data.deviceBreakdown.Desktop + data.deviceBreakdown.Mobile + data.deviceBreakdown['Installed PWA'],
    1
  );

  return (
    <section id="people-usage" className="border-t border-white/10 py-16">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wide text-[#F2B705]">
            Live Audience Monitor · Shared Across All Viewers
          </p>
          <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-[#F4F4F5] sm:text-3xl">
            How People Are Using MyReel
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs text-zinc-400">Auto-updates every 15s</span>
          <button
            type="button"
            onClick={() => loadSummary(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-[#131317] px-3 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-[#F2B705]/50 hover:text-white disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing' : 'Refresh Live'}</span>
          </button>
        </div>
      </div>

      {/* 4-Column Real Audience KPIs */}
      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-[#131317] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-400">Active People (5m)</span>
            <Activity className="h-4 w-4 text-emerald-400" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#F4F4F5]">
            {loading ? '—' : data.activeNowCount}
          </p>
          <p className="mt-1 text-xs text-zinc-500">Online right now</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#131317] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-400">Total Unique People</span>
            <Users className="h-4 w-4 text-[#F2B705]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#F4F4F5]">
            {loading ? '—' : data.totalPeople}
          </p>
          <p className="mt-1 text-xs text-zinc-500">Browsers &amp; devices recorded</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#131317] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-400">Videos Played</span>
            <Play className="h-4 w-4 text-[#F2B705]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#F4F4F5]">
            {loading ? '—' : data.totalVideoPlays}
          </p>
          <p className="mt-1 text-xs text-zinc-500">Cartoons, movies &amp; TV streams</p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#131317] p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs text-zinc-400">Ratings &amp; Comments</span>
            <Smartphone className="h-4 w-4 text-zinc-400" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-3xl font-semibold tabular-nums text-[#F4F4F5]">
            {loading ? '—' : totalFeedback}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {data.totalAppReviews} app reviews · {data.totalVideoComments} video comments
          </p>
        </div>
      </div>

      {/* Main Two-Column People & Activity Grid */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Left: People Currently / Recently Using the App + Live Feed */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-white/10 bg-[#131317] p-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h3 className="font-display text-base font-semibold text-[#F4F4F5]">
                  People on MyReel
                </h3>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Each visitor, their device, what they last opened, and plays count.
                </p>
              </div>
              <span className="font-mono text-xs tabular-nums text-zinc-400">
                {data.recentVisitors.length} shown
              </span>
            </div>

            {data.recentVisitors.length === 0 ? (
              <p className="mt-4 text-xs text-zinc-500">
                No visitor activity recorded yet. Open a video, browse seasons, or rate the app to
                see live entries appear here.
              </p>
            ) : (
              <div className="mt-4 divide-y divide-white/10">
                {data.recentVisitors.map((person) => (
                  <div
                    key={person.visitorId}
                    className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-display font-semibold text-[#F4F4F5]">
                          {person.label}
                        </span>
                        <span className="text-zinc-500">·</span>
                        <span className="text-zinc-400">{person.deviceType}</span>
                        <span className="text-zinc-500">·</span>
                        <span
                          className={
                            person.isOnlineNow ? 'font-medium text-emerald-400' : 'text-zinc-500'
                          }
                        >
                          {person.isOnlineNow ? 'Active now' : formatRelativeTime(person.lastSeen)}
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs text-zinc-400">
                        {formatActionLabel(person.lastAction)}
                        {person.lastTitle ? `: ${person.lastTitle}` : ''}
                      </p>
                    </div>
                    <span className="font-mono text-xs tabular-nums text-[#F2B705] shrink-0">
                      {person.totalPlays} {person.totalPlays === 1 ? 'play' : 'plays'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#131317] p-6">
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div>
                <h3 className="font-display text-base font-semibold text-[#F4F4F5]">
                  Live Activity Stream
                </h3>
                <p className="mt-0.5 text-xs text-zinc-400">
                  Every play, search, VIP unlock, rating, and comment in chronological order.
                </p>
              </div>
              <span className="font-mono text-xs tabular-nums text-zinc-400">
                Latest {data.recentEvents.length}
              </span>
            </div>

            {data.recentEvents.length === 0 ? (
              <p className="mt-4 text-xs text-zinc-500">Waiting for viewer events...</p>
            ) : (
              <div className="mt-4 max-h-72 space-y-2.5 overflow-y-auto pr-1">
                {data.recentEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-[#09090B]/70 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="text-zinc-200">
                        <span className="font-semibold text-[#F4F4F5]">{ev.visitorLabel}</span>{' '}
                        <span className="text-zinc-400">{formatActionLabel(ev.action)}</span>
                        {ev.targetTitle && (
                          <span className="font-medium text-[#F2B705]"> {ev.targetTitle}</span>
                        )}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-zinc-500">
                        {ev.deviceType}
                        {ev.detail ? ` · ${ev.detail}` : ''}
                      </p>
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-zinc-500 shrink-0">
                      {formatRelativeTime(ev.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Most Watched Videos + Device & Feature Breakdown */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-white/10 bg-[#131317] p-6">
            <h3 className="font-display text-base font-semibold text-[#F4F4F5]">
              Most Watched by People
            </h3>
            <p className="mt-0.5 text-xs text-zinc-400">
              Top cartoons and movies played across all viewers.
            </p>

            {data.topWatched.length === 0 ? (
              <p className="mt-5 text-xs text-zinc-500">
                Play any cartoon or movie to rank it here.
              </p>
            ) : (
              <div className="mt-5 space-y-3.5">
                {data.topWatched.map((item) => {
                  const pct = Math.max(10, Math.round((item.plays / maxPlays) * 100));
                  return (
                    <div key={item.id} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-3 text-xs">
                        <span className="truncate font-medium text-[#F4F4F5]">{item.title}</span>
                        <span className="font-mono tabular-nums text-[#F2B705] shrink-0">
                          {item.plays} {item.plays === 1 ? 'play' : 'plays'}
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#09090B]">
                        <div
                          className="h-full rounded-full bg-[#F2B705] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#131317] p-6">
            <div className="flex items-center gap-2">
              <Monitor className="h-4 w-4 text-[#F2B705]" aria-hidden="true" />
              <h3 className="font-display text-base font-semibold text-[#F4F4F5]">
                Devices &amp; Feature Usage
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-zinc-400">
              How viewers access MyReel and which tools they use.
            </p>

            <div className="mt-5 space-y-3">
              {(
                [
                  { label: 'Desktop Browser', count: data.deviceBreakdown.Desktop },
                  { label: 'Mobile Browser', count: data.deviceBreakdown.Mobile },
                  { label: 'Installed PWA / App', count: data.deviceBreakdown['Installed PWA'] },
                ] as const
              ).map((row) => {
                const pct = row.count === 0 ? 0 : Math.max(8, Math.round((row.count / totalDevices) * 100));
                return (
                  <div key={row.label} className="space-y-1">
                    <div className="flex items-center justify-between text-xs tabular-nums">
                      <span className="text-zinc-300">{row.label}</span>
                      <span className="font-mono text-zinc-400">{row.count} people</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#09090B]">
                      <div
                        className="h-full rounded-full bg-zinc-400 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/10 pt-5 text-xs tabular-nums">
              <div className="rounded-xl border border-white/10 bg-[#09090B]/70 p-3">
                <p className="text-zinc-400">TV &amp; Video Searches</p>
                <p className="mt-1 font-mono text-lg font-semibold text-[#F4F4F5]">
                  {data.totalSearches}
                </p>
              </div>
              <div className="rounded-xl border border-white/10 bg-[#09090B]/70 p-3">
                <p className="text-zinc-400">Arcade Games Played</p>
                <p className="mt-1 font-mono text-lg font-semibold text-[#F4F4F5]">
                  {data.totalGamesPlayed ?? 0}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
