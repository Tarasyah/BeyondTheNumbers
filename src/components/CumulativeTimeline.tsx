// src/components/CumulativeTimeline.tsx
'use client';

import { useMemo, useState, useRef, useEffect, type CSSProperties } from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Slider } from '@/components/ui/slider';
import { Skeleton } from '@/components/ui/skeleton';
import { format, parseISO, differenceInDays } from 'date-fns';

type TimelineDataPoint = { date: string; killed_cum?: number | null; injured_cum?: number | null };

const PURPLE_HSL = '271 76% 53%';
const PURPLE_COLOR = 'hsl(271 76% 53%)';
const MAX_SVG_POINTS = 320;

const CustomTooltip = ({
  active,
  payload,
  metricLabel,
}: any) => {
  if (active && payload && payload.length) {
    const point = payload[0].payload;
    return (
      <div className="bg-background/95 px-3 py-2 border border-border/60 rounded-md shadow-md">
        <p className="text-xs font-medium text-foreground">
          {format(parseISO(point.isoDate), 'MMM d, yyyy')}
        </p>
        <p className="text-sm font-semibold text-primary tabular-nums mt-0.5">
          {`${metricLabel}: ${Number(payload[0].value).toLocaleString()}`}
        </p>
      </div>
    );
  }
  return null;
};

// Custom hook for count-up animation when value changes
const useAnimatedValue = (endValue: number, duration = 300) => {
  const [animatedValue, setAnimatedValue] = useState(0);
  const valueRef = useRef(0);

  useEffect(() => {
    if (valueRef.current === endValue) {
      setAnimatedValue(endValue);
      return;
    }

    const startValue = valueRef.current;
    let startTime: number | null = null;

    const animate = (timestamp: number) => {
      if (!startTime) startTime = timestamp;
      const elapsedTime = timestamp - startTime;
      const progress = Math.min(elapsedTime / duration, 1);

      const currentValue = Math.floor(startValue + (endValue - startValue) * progress);
      setAnimatedValue(currentValue);

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        setAnimatedValue(endValue);
        valueRef.current = endValue;
      }
    };

    requestAnimationFrame(animate);

    return () => {
      valueRef.current = endValue;
    };
  }, [endValue, duration]);

  return animatedValue;
};

export function CumulativeTimeline({
  data,
  isDownloading = false,
  colorTheme = 'red',
  metric = 'killed_cum',
  metricLabel = 'killed',
  title = 'Cumulative Casualties Over Time',
  subtitle = '*Official reports only tell a small part of this story. A study by Dr. Gideon Polya and Dr. Richard Hill projects a potential 680,000 Palestinian deaths by April 2025—a figure that reveals the death toll from the humanitarian crisis is far greater than we know.',
}: {
  data: TimelineDataPoint[] | null;
  isDownloading?: boolean;
  colorTheme?: 'red' | 'purple';
  metric?: 'killed_cum' | 'injured_cum';
  metricLabel?: string;
  title?: string;
  subtitle?: string;
}) {
  const [sliderValue, setSliderValue] = useState<number[]>([100]);
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const [isClient, setIsClient] = useState(false);
  const [accentColor, setAccentColor] = useState(
    colorTheme === 'purple' ? PURPLE_COLOR : 'hsl(348 83% 47%)'
  );

  useEffect(() => {
    setIsClient(true);

    if (colorTheme === 'purple') {
      setAccentColor(PURPLE_COLOR);
      return;
    }

    if (typeof window !== 'undefined') {
      const computedStyle = getComputedStyle(document.documentElement);
      const hslValue = computedStyle.getPropertyValue('--primary').trim();
      if (hslValue) {
        setAccentColor(`hsl(${hslValue})`);
      }
    }
  }, [colorTheme]);

  const { chartData, svgChartData, startDate } = useMemo(() => {
    if (!data) return { chartData: [], svgChartData: [], startDate: null };

    const filteredData = data
      .filter((d) => d.date && d[metric] != null)
      .map((d) => ({
        fullDate: parseISO(d.date),
        date: format(parseISO(d.date), 'MMM d'),
        Value: d[metric] as number,
        isoDate: d.date,
      }));

    if (filteredData.length < 2) {
      return { chartData: [], svgChartData: [], startDate: null };
    }

    // Downsample SVG path points on large time series while preserving first/last points
    // and keeping the full array for day-by-day slider accuracy.
    let sampled = filteredData;
    if (filteredData.length > MAX_SVG_POINTS) {
      const step = Math.ceil(filteredData.length / MAX_SVG_POINTS);
      sampled = filteredData.filter(
        (_, idx) => idx === 0 || idx === filteredData.length - 1 || idx % step === 0
      );
    }

    return {
      chartData: filteredData,
      svgChartData: sampled,
      startDate: filteredData[0].fullDate,
    };
  }, [data, metric]);

  const handleSliderChange = (value: number[]) => {
    setSliderValue(value);
  };

  const activeDataIndex = useMemo(() => {
    if (chartData.length === 0) return 0;
    const percentage = sliderValue[0] / 100;
    return Math.floor((chartData.length - 1) * percentage);
  }, [chartData, sliderValue]);

  const activeDataPoint = useMemo(() => chartData[activeDataIndex], [chartData, activeDataIndex]);
  const activeDate = activeDataPoint?.fullDate;
  const dayNumber = startDate && activeDate ? differenceInDays(activeDate, startDate) + 1 : 0;
  const animatedCount = useAnimatedValue(activeDataPoint?.Value ?? 0, 300);

  const linePositionPercentage = useMemo(() => {
    if (chartData.length <= 1) return 0;
    return (activeDataIndex / (chartData.length - 1)) * 100;
  }, [activeDataIndex, chartData.length]);

  const wrapperStyle: CSSProperties | undefined =
    colorTheme === 'purple'
      ? ({ '--primary': PURPLE_HSL, '--ring': PURPLE_HSL } as CSSProperties)
      : undefined;

  const gradientId = `timeline-gradient-${colorTheme}-${metric}`;
  const capitalizedLabel = metricLabel.charAt(0).toUpperCase() + metricLabel.slice(1);

  if (!chartData || chartData.length === 0 || !isClient) {
    return (
      <div className="p-4 md:p-8" style={wrapperStyle}>
        <h2 className="text-2xl font-semibold leading-none tracking-tight">{title}</h2>
        <p className="text-xs text-muted-foreground mt-2">{subtitle}</p>
        <div className="mt-6 space-y-4">
          <Skeleton className="h-[350px] w-full rounded-lg" />
          <Skeleton className="h-2 w-full rounded-full" />
          <Skeleton className="h-4 w-40 mx-auto" />
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden" style={wrapperStyle}>
      <div className="p-4 md:p-8 space-y-2">
        <h2 className="text-2xl font-semibold leading-none tracking-tight">{title}</h2>
        <p className="text-xs text-muted-foreground mt-2">{subtitle}</p>
      </div>
      <div className="relative px-4 md:px-8">
        <div className="h-[350px] relative" ref={chartContainerRef}>
          <ResponsiveContainer width="100%" height="100%" key={isDownloading ? 'downloading' : 'normal'}>
            <AreaChart data={svgChartData} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={accentColor} stopOpacity={0.8} />
                  <stop offset="95%" stopColor={accentColor} stopOpacity={0.1} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" tickLine={false} axisLine={false} tick={false} />
              <YAxis hide={true} domain={['dataMin', 'auto']} />
              <Tooltip
                cursor={{ stroke: accentColor, strokeWidth: 1, strokeDasharray: '3 3' }}
                content={<CustomTooltip metricLabel={capitalizedLabel} />}
              />
              <Area
                type="monotone"
                dataKey="Value"
                stroke={accentColor}
                strokeWidth={2}
                fillOpacity={1}
                fill={`url(#${gradientId})`}
                isAnimationActive={!isDownloading}
                animationDuration={isDownloading ? 0 : 2500}
              />
            </AreaChart>
          </ResponsiveContainer>
          {activeDataPoint && (
            <>
              <div
                className="absolute top-0 bottom-0 w-px bg-primary/80 pointer-events-none"
                style={{
                  left: `calc(${linePositionPercentage}% - 1px)`,
                  transform: 'translateX(0)',
                  borderColor: accentColor,
                  borderStyle: 'dashed',
                }}
              ></div>
              {/* Desktop view for the count */}
              <div
                className="hidden md:block absolute top-2/3 -translate-y-1/2 text-right pointer-events-none"
                style={{ right: '4rem' }}
              >
                <div className="text-3xl font-bold text-primary md:text-6xl tabular-nums">
                  {animatedCount.toLocaleString()}
                </div>
                <div className="text-xl text-muted-foreground mt-1">{metricLabel}</div>
              </div>
            </>
          )}
        </div>

        {/* Mobile view for the count - Below chart, above slider */}
        {activeDataPoint && (
          <div className="md:hidden text-center my-4">
            <div className="text-[3rem] font-bold text-primary tabular-nums">{animatedCount.toLocaleString()}</div>
            <div className="text-lg text-muted-foreground">{metricLabel}</div>
          </div>
        )}

        <div className="mt-8 px-4 pb-4">
          <div className="w-full mx-auto">
            <Slider
              value={sliderValue}
              onValueChange={handleSliderChange}
              max={100}
              step={0.1}
            />
          </div>
          {activeDate && (
            <div className="text-center mt-4 text-muted-foreground tabular-nums">
              {format(activeDate, 'MMM d, yyyy')} (Day {dayNumber})
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
