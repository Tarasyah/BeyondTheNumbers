// src/app/lebanon/page.tsx
import { getLebanonOverviewStats, getLebanonCasualties } from '@/app/actions';
import { LebanonClient } from '@/components/lebanon-client';

export const revalidate = 3600; // Cache via ISR for 1 hour (daily dataset updates)

export default async function LebanonPage() {
  const [overviewData, timelineData] = await Promise.all([
    getLebanonOverviewStats(),
    getLebanonCasualties(),
  ]);

  return <LebanonClient overviewData={overviewData} timelineData={timelineData} />;
}
