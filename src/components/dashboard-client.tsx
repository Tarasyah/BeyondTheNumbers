// src/components/dashboard-client.tsx
"use client";

import { useRef, useState, useEffect, useMemo } from 'react';
import dynamic from 'next/dynamic';
import type { getOverviewStats, getCumulativeCasualties, getAgeDistribution } from '@/app/actions';
import type { Hadith } from '@/lib/hadiths';
import { AreaChart, Area, XAxis, YAxis } from 'recharts';
import { format, parseISO, differenceInDays } from 'date-fns';

// Import above-the-fold components eagerly; lazy-load below-the-fold heavy sections
import { Overview, SecondaryOverview } from '@/components/Overview';
import { CumulativeTimeline } from '@/components/CumulativeTimeline';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Download, LoaderCircle } from 'lucide-react';

const AgeDistribution = dynamic(
  () => import('@/components/AgeDistribution').then((m) => m.AgeDistribution),
  {
    loading: () => (
      <div className="p-4 md:p-8 space-y-4">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="h-[300px] w-full rounded-lg" />
      </div>
    ),
  }
);

const InfrastructureStats = dynamic(
  () => import('@/components/InfrastructureStats').then((m) => m.InfrastructureStats),
  {
    loading: () => (
      <div className="p-6 md:p-8 space-y-6">
        <Skeleton className="h-6 w-72" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-28 w-full rounded-lg" />
            ))}
          </div>
          <Skeleton className="h-64 md:h-80 w-full rounded-lg" />
        </div>
      </div>
    ),
  }
);

type OverviewData = Awaited<ReturnType<typeof getOverviewStats>>;
type TimelineData = Awaited<ReturnType<typeof getCumulativeCasualties>>;
type AgeData = Awaited<ReturnType<typeof getAgeDistribution>>;
type InfraResult = { data: any | null; error: any };

const EXPORT_PRIMARY_COLOR = 'hsl(348, 83%, 47%)';

function ExportSnapshot({
  exportRef,
  overviewData,
  timelineData,
  randomHadith,
}: {
  exportRef: React.RefObject<HTMLDivElement>;
  overviewData: OverviewData;
  timelineData: TimelineData;
  randomHadith: Hadith | null;
}) {
  const { chartData, latestPoint, dayNumber } = useMemo(() => {
    if (!timelineData) return { chartData: [], latestPoint: null, dayNumber: 0 };

    const filtered = timelineData
      .filter((d) => d.date && d.killed_cum != null)
      .map((d) => ({
        fullDate: parseISO(d.date),
        date: format(parseISO(d.date), 'MMM d'),
        Killed: d.killed_cum as number,
        isoDate: d.date,
      }));

    if (filtered.length < 2) return { chartData: [], latestPoint: null, dayNumber: 0 };

    const start = filtered[0].fullDate;
    const last = filtered[filtered.length - 1];
    const days = differenceInDays(last.fullDate, start) + 1;

    return { chartData: filtered, latestPoint: last, dayNumber: days };
  }, [timelineData]);

  const cards = [
    { title: 'Killed in Gaza', value: overviewData?.totalKilled, purple: false },
    { title: 'Injured in Gaza', value: overviewData?.totalInjured, purple: false },
    { title: 'Children Killed', value: overviewData?.childrenKilled, purple: false },
    { title: 'Child Famine Deaths', value: overviewData?.childFamine, purple: false },
    { title: 'Journalists Killed (Gaza)', value: overviewData?.pressKilled, purple: false },
    { title: 'Killed in West Bank', value: overviewData?.killedInWestBank, purple: true },
  ];

  return (
    <div
      style={{
        position: 'fixed',
        left: '-99999px',
        top: 0,
        pointerEvents: 'none',
        zIndex: -1,
      }}
      aria-hidden="true"
    >
      <div
        ref={exportRef}
        className="font-sans antialiased"
        style={{
          width: '900px',
          backgroundColor: '#000000',
          color: '#f4f4f5',
          paddingTop: '40px',
          paddingBottom: '56px',
          paddingLeft: '48px',
          paddingRight: '48px',
          boxSizing: 'border-box',
          borderStyle: 'none',
          borderWidth: 0,
          borderColor: 'transparent',
          ['--border' as any]: '0 0% 0%',
        }}
      >
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <h1
            style={{
              fontSize: '92px',
              lineHeight: 1.05,
              fontWeight: 700,
              letterSpacing: '0.05em',
              color: '#ffffff',
              margin: '0 0 16px 0',
            }}
          >
            BEYOND THE <span style={{ color: '#e11d48' }}>NUMBERS</span>
          </h1>
          <p
            style={{
              maxWidth: '672px',
              margin: '0 auto',
              fontSize: '16px',
              lineHeight: 1.5,
              color: '#a1a1aa',
            }}
          >
            We created the Palestine Data &amp; Memorial Project to ensure that every voice is heard
            and every number is understood.
          </p>
        </div>

        {/* 6 Stat Cards: always 3x2 grid with single-line labels */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: '20px',
            marginBottom: '56px',
          }}
        >
          {cards.map((card) => (
            <div
              key={card.title}
              data-export-keep-border="true"
              style={{
                backgroundColor: '#1e1e22',
                border: card.purple
                  ? '1px solid rgba(138, 43, 226, 0.7)'
                  : '1px solid rgba(225, 29, 72, 0.55)',
                borderRadius: '8px',
                padding: '18px 16px',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                boxSizing: 'border-box',
              }}
            >
              <div
                style={{
                  fontSize: '36px',
                  lineHeight: '40px',
                  fontWeight: 700,
                  color: '#e11d48',
                  marginBottom: '8px',
                  whiteSpace: 'nowrap',
                }}
              >
                {card.value === null || card.value === undefined
                  ? 'N/A'
                  : card.value.toLocaleString()}
              </div>
              <div
                style={{
                  fontSize: '12px',
                  lineHeight: '16px',
                  fontWeight: 500,
                  color: '#a1a1aa',
                  whiteSpace: 'nowrap',
                }}
              >
                {card.title}
              </div>
            </div>
          ))}
        </div>

        {/* Cumulative Casualties Section */}
        <div style={{ marginBottom: '48px' }}>
          <div style={{ padding: '0 8px 16px 8px' }}>
            <h2
              style={{
                fontSize: '24px',
                lineHeight: 1.2,
                fontWeight: 600,
                color: '#f4f4f5',
                margin: 0,
              }}
            >
              Cumulative Casualties Over Time
            </h2>
            <p
              style={{
                fontSize: '12px',
                lineHeight: 1.5,
                color: '#a1a1aa',
                marginTop: '8px',
                marginBottom: 0,
              }}
            >
              *Official reports only tell a small part of this story. A study by Dr. Gideon Polya
              and Dr. Richard Hill projects a potential 680,000 Palestinian deaths by April 2025—a
              figure that reveals the death toll from the humanitarian crisis is far greater than we
              know.
            </p>
          </div>

          {chartData.length >= 2 && latestPoint && (
            <div style={{ padding: '0 8px' }}>
              <div style={{ position: 'relative', width: '788px', height: '350px' }}>
                <AreaChart
                  width={788}
                  height={350}
                  data={chartData}
                  margin={{ top: 10, right: 0, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="exportColorKilled" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={EXPORT_PRIMARY_COLOR} stopOpacity={0.8} />
                      <stop offset="95%" stopColor={EXPORT_PRIMARY_COLOR} stopOpacity={0.1} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" tickLine={false} axisLine={false} tick={false} />
                  <YAxis hide={true} domain={['dataMin', 'auto']} />
                  <Area
                    type="monotone"
                    dataKey="Killed"
                    stroke={EXPORT_PRIMARY_COLOR}
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#exportColorKilled)"
                    isAnimationActive={false}
                  />
                </AreaChart>

                {/* Dashed line at 100% */}
                <div
                  data-export-keep-border="true"
                  style={{
                    position: 'absolute',
                    top: 0,
                    bottom: 0,
                    right: 0,
                    width: '1px',
                    borderStyle: 'none',
                    borderWidth: 0,
                    borderRight: `1px dashed ${EXPORT_PRIMARY_COLOR}`,
                  }}
                />

                {/* Total killed inside bottom-right of chart */}
                <div
                  style={{
                    position: 'absolute',
                    top: '66%',
                    right: '64px',
                    transform: 'translateY(-50%)',
                    textAlign: 'right',
                  }}
                >
                  <div
                    style={{
                      fontSize: '60px',
                      lineHeight: 1,
                      fontWeight: 700,
                      color: '#e11d48',
                    }}
                  >
                    {latestPoint.Killed.toLocaleString()}
                  </div>
                  <div
                    style={{
                      fontSize: '20px',
                      color: '#a1a1aa',
                      marginTop: '6px',
                    }}
                  >
                    killed
                  </div>
                </div>
              </div>

              {/* Static 100% Slider bar */}
              <div style={{ marginTop: '32px', padding: '0 12px' }}>
                <div
                  style={{
                    position: 'relative',
                    height: '8px',
                    width: '100%',
                    borderRadius: '9999px',
                    backgroundColor: '#e11d48',
                  }}
                >
                  <div
                    data-export-keep-border="true"
                    style={{
                      position: 'absolute',
                      right: '-2px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      width: '20px',
                      height: '20px',
                      borderRadius: '9999px',
                      backgroundColor: '#17171a',
                      border: '2px solid #e11d48',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
                <div
                  style={{
                    textAlign: 'center',
                    marginTop: '16px',
                    fontSize: '16px',
                    color: '#a1a1aa',
                  }}
                >
                  {format(latestPoint.fullDate, 'MMM d, yyyy')} (Day {dayNumber})
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Random Hadith Section */}
        {randomHadith && (
          <div style={{ padding: '24px 32px 0 32px', textAlign: 'center' }}>
            <blockquote
              className="font-im-fell"
              style={{
                fontSize: '24px',
                lineHeight: 1.45,
                color: '#e4e4e7',
                margin: 0,
              }}
            >
              "{randomHadith.text}"
            </blockquote>
            <footer
              style={{
                marginTop: '20px',
                fontSize: '14px',
                color: '#a1a1aa',
              }}
            >
              ({randomHadith.narrator})
            </footer>
          </div>
        )}
      </div>
    </div>
  );
}

// The new client component that receives all data as props
export function DashboardClient({
  overviewData,
  timelineData,
  ageData,
  infraResult,
  allHadiths,
}: {
  overviewData: OverviewData;
  timelineData: TimelineData;
  ageData: AgeData;
  infraResult: InfraResult;
  allHadiths: Hadith[];
}) {
  const exportRef = useRef<HTMLDivElement>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [randomHadith, setRandomHadith] = useState<Hadith | null>(null);

  useEffect(() => {
    // Select a random hadith on the client side
    if (allHadiths && allHadiths.length > 0) {
      const randomIndex = Math.floor(Math.random() * allHadiths.length);
      setRandomHadith(allHadiths[randomIndex]);
    }
  }, [allHadiths]);

  const handleDownloadClick = () => {
    if (isDownloading) {
      return;
    }

    setIsDownloading(true);

    // Wait for ExportSnapshot to mount and paint its SVG cleanly
    requestAnimationFrame(() => {
      setTimeout(async () => {
        const node = exportRef.current;
        if (!node) {
          setIsDownloading(false);
          return;
        }

        // Neutralize Tailwind Preflight's `* { border-style: solid }` so dom-to-image-more
        // does not render unwanted grey/white borders around layout boxes.
        const allNodes = [node, ...Array.from(node.querySelectorAll('*'))];
        for (const el of allNodes) {
          if (el instanceof HTMLElement || el instanceof SVGElement) {
            el.style.boxShadow = 'none';
            el.style.outline = 'none';
            if (el.getAttribute('data-export-keep-border') !== 'true') {
              el.style.borderStyle = 'none';
              el.style.borderWidth = '0px';
              el.style.borderColor = 'transparent';
            }
          }
        }

        try {
          const { default: domtoimage } = await import('dom-to-image-more');
          const dataUrl = await domtoimage.toPng(node, {
            quality: 0.98,
            width: 900,
            height: node.scrollHeight,
            bgcolor: '#000000',
          });
          const link = document.createElement('a');
          link.download = 'palestine-data-hub.png';
          link.href = dataUrl;
          link.click();
        } catch (error) {
          console.error('Failed to generate summary image:', error);
        } finally {
          setIsDownloading(false);
        }
      }, 150);
    });
  };

  return (
    <main className="space-y-16 p-4 md:p-8">
      <div>
        <header className="text-center">
          <div className="flex justify-center items-center gap-4 mb-4">
            <h1 className="text-4xl sm:text-5xl font-bold tracking-wider md:text-8xl">
              BEYOND THE <span className="text-primary">NUMBERS</span>
            </h1>
          </div>
          <p className="mx-auto max-w-2xl text-sm text-muted-foreground md:text-base">
            We created the Palestine Data & Memorial Project to ensure that every
            voice is heard and every number is understood.
          </p>
        </header>

        {/* Overview Section */}
        <div className="mt-16">
          <Overview stats={overviewData} />
        </div>

        {/* Cumulative Casualties Section */}
        <div className="mt-16">
          <CumulativeTimeline data={timelineData} isDownloading={false} />
        </div>

        {/* Random Hadith Section */}
        {randomHadith && (
          <div className="mt-16 p-6 md:p-8">
            <blockquote className="text-center font-im-fell text-foreground/90 space-y-4">
              <p className="text-xl md:text-2xl">
                "{randomHadith.text}"
              </p>
            </blockquote>
            <footer className="text-center text-muted-foreground mt-6 text-sm font-sans">
              ({randomHadith.narrator})
            </footer>
          </div>
        )}
      </div>

      {/* Download Button Section (available in all modes) */}
      <div className="flex justify-center">
        <Button onClick={handleDownloadClick} variant="default" disabled={isDownloading} className="min-h-[44px] px-6">
          {isDownloading ? <LoaderCircle className="animate-spin" /> : <Download />}
          {isDownloading ? 'Processing...' : 'Download as Image'}
        </Button>
      </div>

      {/* Dedicated fixed-layout off-screen snapshot for consistent image exports */}
      {isDownloading && (
        <ExportSnapshot
          exportRef={exportRef}
          overviewData={overviewData}
          timelineData={timelineData}
          randomHadith={randomHadith}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-1 gap-8">
        <AgeDistribution data={ageData} />
      </div>

      <SecondaryOverview stats={overviewData} />

      {/* Static Hadith Section */}
      <div className="p-6 md:p-8">
        <blockquote className="text-justify font-cabin-sketch text-foreground/90 space-y-4">
          <p className="text-xl md:text-2xl text-primary">
            The Messenger of Allah صلى الله عليه وسلم said: “Nations are about to unite (and call) each other to set upon you, just as diners are invited to a plate of food.”
          </p>
          <p className="text-xl md:text-2xl text-foreground">
            A companion asked: “Will it be because of our lack of numbers that day ?”
          </p>
          <p className="text-xl md:text-2xl text-foreground">
            He صلى الله عليه وسلم said: “Rather, you will be many on that day, but you will be like scum foam (that floats) on the river. Allah will remove the fear of you from the hearts of your enemies and put Wahn into your hearts.”
          </p>
          <p className="text-2xl md:text-3xl text-primary">
            A companion asked: “O Messenger of Allah, what is Wahn?” <br /> He صلى الله عليه وسلم said: “Love for the dunya and hatred for death.”
          </p>
        </blockquote>
        <footer className="text-center text-muted-foreground mt-6 text-sm font-sans">
          (Narrated by Abu Dawud 4297)
        </footer>
      </div>

      <InfrastructureStats data={infraResult?.data} />

      {/* Quran Verse Section */}
      <div className="pb-8">
        <blockquote className="text-center font-fredericka-the-great text-2xl md:text-3xl text-primary">
          "And We said to the wrongdoers: 'Taste the punishment of hell which you previously denied'"
        </blockquote>
        <footer className="text-center text-muted-foreground mt-4 text-sm font-sans">
          (QS. Saba: 42)
        </footer>
      </div>

      {/* Boycott Button Section */}
      <div className="text-center pb-8">
        <a
          href="https://boycottlist.vercel.app"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center px-8 py-3 text-lg font-semibold text-white rounded-md transition-all transform hover:scale-105 duration-300 ease-in-out hover:shadow-2xl hover:shadow-primary/60"
          style={{ background: 'linear-gradient(to right, #000 50%, hsl(var(--primary)) 50%)' }}
        >
          Check out our boycott list
        </a>
      </div>

      {/* Data Source Section */}
      <div className="pt-12 pb-4">
        <p className="font-lato text-xs text-muted-foreground text-center">
          This project is inspired by{' '}
          <a
            href="https://genocidemonitor.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:text-primary/80 no-underline"
          >
            Genocide Monitor
          </a>
          . All data on the dashboard is sourced from the Palestine Datasets
          project by Tech For Palestine, compiled from various official sources
          including the Gaza Ministry of Health and UN OCHA.{' '}
          <a
            href="https://data.techforpalestine.org/docs/killed-in-gaza/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary hover:text-primary/80 no-underline"
          >
            View the full methodology
          </a>
          .
        </p>
      </div>
    </main>
  );
}
