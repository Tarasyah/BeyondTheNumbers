// src/components/lebanon-client.tsx
'use client';

import type { LebanonOverviewStatsResult, getLebanonCasualties } from '@/app/actions';
import { StatCard } from '@/components/Overview';
import { CumulativeTimeline } from '@/components/CumulativeTimeline';

type LebanonTimelineData = Awaited<ReturnType<typeof getLebanonCasualties>>;

export function LebanonClient({
  overviewData,
  timelineData,
}: {
  overviewData: LebanonOverviewStatsResult | null;
  timelineData: LebanonTimelineData;
}) {
  return (
    <main className="space-y-16 p-4 md:p-8">
      <header className="text-center">
        <div className="flex flex-col items-center justify-center gap-2 mb-4">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-wider md:text-8xl">
            BEYOND THE <span className="text-primary">NUMBERS</span>
          </h1>
          <h2 className="text-4xl sm:text-5xl font-extrabold tracking-widest md:text-7xl text-[#9333ea]">
            LEBANON
          </h2>
        </div>
        <p className="mx-auto max-w-2xl text-sm text-muted-foreground md:text-base">
          Documenting the human cost and cumulative casualties reported across Lebanon.
        </p>
        {overviewData?.lastUpdate && (
          <p className="mt-2 text-xs text-muted-foreground tabular-nums">
            Last updated: {overviewData.lastUpdate}
            {overviewData.firstReport ? ` · Reporting since ${overviewData.firstReport}` : ''}
          </p>
        )}
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6 max-w-4xl mx-auto">
        <StatCard title="Killed in Lebanon" value={overviewData?.killedInLebanon} variant="purple" />
        <StatCard title="Injured in Lebanon" value={overviewData?.injuredInLebanon} variant="purple" />
        <StatCard title="Total Reports" value={overviewData?.reports} variant="purple" />
      </div>

      <CumulativeTimeline
        data={timelineData}
        colorTheme="purple"
        metric="killed_cum"
        metricLabel="killed"
        title="Cumulative Killed Over Time (Lebanon)"
        subtitle="Daily cumulative fatalities reported in Lebanon from Tech For Palestine datasets (OCHA & MoPH Lebanon)."
      />

      <CumulativeTimeline
        data={timelineData}
        colorTheme="purple"
        metric="injured_cum"
        metricLabel="injured"
        title="Cumulative Injured Over Time (Lebanon)"
        subtitle="Daily cumulative injuries reported in Lebanon from Tech For Palestine datasets (OCHA & MoPH Lebanon)."
      />

      <div className="pt-8 pb-4">
        <p className="font-lato text-xs text-muted-foreground text-center">
          Lebanon casualty data is sourced from the{' '}
          <a
            href="https://data.techforpalestine.org/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#9333ea] hover:opacity-80 no-underline"
          >
            Tech For Palestine
          </a>{' '}
          datasets (OCHA &amp; Ministry of Public Health Lebanon).
        </p>
      </div>
    </main>
  );
}
