import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { CARTOON_SERIES_CATALOG, FEATURE_MOVIES_CATALOG } from '../data/catalog';

interface ProgressRecord {
  currentTime: number;
  duration: number;
}

interface CatalogChartBoxProps {
  progressMap: Record<string, ProgressRecord>;
  savedIds: string[];
  watchedGuideEpisodes: number[];
}

type ChartView = 'cartoons' | 'movies' | 'activity';

export function CatalogChartBox({
  progressMap,
  savedIds,
  watchedGuideEpisodes,
}: CatalogChartBoxProps) {
  const [view, setView] = useState<ChartView>('cartoons');

  const cartoonBars = CARTOON_SERIES_CATALOG.map((series) => {
    const episodes = series.seasons.reduce((sum, s) => sum + s.episodes.length, 0);
    const totalMinutes = Math.round(
      series.seasons.reduce(
        (sum, s) => sum + s.episodes.reduce((epSum, ep) => epSum + ep.durationSeconds, 0),
        0
      ) / 60
    );
    return {
      id: series.id,
      label: series.title,
      value: episodes,
      detail: `${series.seasons.length} Seasons · ${totalMinutes} min`,
      accent: series.posterAccent,
    };
  });

  const maxCartoonEps = Math.max(...cartoonBars.map((b) => b.value), 1);

  const genreCounts = ['Mystery & Horror', 'Comedy', 'Adventure', 'Animated Feature'].map(
    (genre) => {
      const items = FEATURE_MOVIES_CATALOG.filter((m) => m.genre === genre);
      const vipCount = items.filter((m) => m.vip).length;
      const totalMinutes = Math.round(
        items.reduce((sum, m) => sum + m.durationSeconds, 0) / 60
      );
      return {
        id: genre,
        label: genre,
        value: items.length,
        detail: `${vipCount} VIP · ${totalMinutes} min`,
      };
    }
  );

  const maxGenreCount = Math.max(...genreCounts.map((g) => g.value), 1);

  const watchedMinutes = Math.round(
    Object.values(progressMap).reduce((sum, rec) => sum + (rec.currentTime || 0), 0) / 60
  );
  const startedStreams = Object.keys(progressMap).length;

  const activityBars = [
    {
      id: 'started',
      label: 'Videos Started',
      value: startedStreams,
      max: Math.max(startedStreams, 10),
      detail: `${startedStreams} titles`,
    },
    {
      id: 'minutes',
      label: 'Minutes Watched',
      value: watchedMinutes,
      max: Math.max(watchedMinutes, 60),
      detail: `${watchedMinutes} min`,
    },
    {
      id: 'saved',
      label: 'Saved to My List',
      value: savedIds.length,
      max: Math.max(savedIds.length, 10),
      detail: `${savedIds.length} saved`,
    },
    {
      id: 'guide',
      label: 'Guide Episodes Watched',
      value: watchedGuideEpisodes.length,
      max: Math.max(watchedGuideEpisodes.length, 20),
      detail: `${watchedGuideEpisodes.length} marked`,
    },
  ];

  return (
    <section aria-label="Catalog and watch charts" className="border-t border-white/10 py-14">
      <div className="rounded-2xl border border-white/10 bg-[#131317] p-6">
        <div className="flex flex-col gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#09090B] text-[#F2B705]">
              <BarChart3 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-xl font-semibold text-[#F4F4F5]">
                Library &amp; Watch Chart Box
              </h2>
              <p className="mt-0.5 text-xs text-zinc-400">
                Compare cartoon episodes per series, feature movies by genre, and your watch
                progress.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#09090B] p-1 self-start">
            {(
              [
                { id: 'cartoons', label: 'Cartoons' },
                { id: 'movies', label: 'Movies' },
                { id: 'activity', label: 'My Activity' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setView(tab.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  view === tab.id
                    ? 'bg-[#F2B705] text-[#09090B]'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 space-y-4">
          {view === 'cartoons' &&
            cartoonBars.map((bar) => {
              const widthPct = Math.max(8, Math.round((bar.value / maxCartoonEps) * 100));
              return (
                <div key={bar.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-4 text-xs">
                    <span className="font-medium text-[#F4F4F5] truncate">{bar.label}</span>
                    <span className="font-mono tabular-nums text-zinc-400 shrink-0">
                      {bar.value} eps · {bar.detail}
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-[#09090B]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${widthPct}%`, backgroundColor: bar.accent }}
                    />
                  </div>
                </div>
              );
            })}

          {view === 'movies' &&
            genreCounts.map((bar) => {
              const widthPct = Math.max(8, Math.round((bar.value / maxGenreCount) * 100));
              return (
                <div key={bar.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-4 text-xs">
                    <span className="font-medium text-[#F4F4F5] truncate">{bar.label}</span>
                    <span className="font-mono tabular-nums text-zinc-400 shrink-0">
                      {bar.value} films · {bar.detail}
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-[#09090B]">
                    <div
                      className="h-full rounded-full bg-[#F2B705] transition-all duration-300"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}

          {view === 'activity' &&
            activityBars.map((bar) => {
              const widthPct =
                bar.value === 0 ? 4 : Math.max(8, Math.round((bar.value / bar.max) * 100));
              return (
                <div key={bar.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-4 text-xs">
                    <span className="font-medium text-[#F4F4F5] truncate">{bar.label}</span>
                    <span className="font-mono tabular-nums text-zinc-400 shrink-0">
                      {bar.detail}
                    </span>
                  </div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-[#09090B]">
                    <div
                      className="h-full rounded-full bg-[#F2B705] transition-all duration-300"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
        </div>
      </div>
    </section>
  );
}
