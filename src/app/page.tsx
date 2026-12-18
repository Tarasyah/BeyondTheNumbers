// src/app/page.tsx
import { getOverviewStats, getCumulativeCasualties, getAgeDistribution, getInfrastructureStats } from './actions';
import { hadiths } from '@/lib/hadiths';
import { DashboardClient } from '@/components/dashboard-client'; // Import the new client component

export const revalidate = 3600; // Cache via ISR for 1 hour (daily dataset updates)

// The main page is now a Server Component
export default async function HomePage() {
  // Fetch all data on the server in parallel
  const [overviewData, timelineData, ageData, infraResult] = await Promise.all([
    getOverviewStats(),
    getCumulativeCasualties(),
    getAgeDistribution(),
    getInfrastructureStats(), // Use the new robust server action
  ]);

  // Pass the fetched data as props to the client component
  // Pass all hadiths to the client to handle random selection there
  return (
    <DashboardClient
      overviewData={overviewData}
      timelineData={timelineData}
      ageData={ageData}
      infraResult={infraResult}
      allHadiths={hadiths}
    />
  );
}
