// src/app/actions.ts
'use server';

import { createPublicClient } from '@/utils/supabase/public';

const SUPABASE_PAGE_SIZE = 1000;

export type OverviewStatsResult = {
  totalKilled: number;
  totalInjured: number;
  childrenKilled: number;
  womenKilled: number;
  killedInWestBank: number;
  childFamine: number;
  pressKilled: number;
  medicalKilled: number;
  civilDefenceKilled: number;
  settlerAttacks: number;
};

export type LebanonOverviewStatsResult = {
  killedInLebanon: number;
  injuredInLebanon: number;
  reports: number;
  firstReport: string | null;
  lastUpdate: string | null;
};

async function fetchAllOrderedRows<T>(
  tableName: string,
  selectColumns: string,
  notNullColumn: string
): Promise<T[]> {
  const supabase = createPublicClient();
  const allRows: T[] = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from(tableName)
      .select(selectColumns)
      .not(notNullColumn, 'is', null)
      .order('date', { ascending: true })
      .range(from, from + SUPABASE_PAGE_SIZE - 1);

    if (error) {
      console.error(`Error fetching ${tableName} rows:`, error);
      return allRows;
    }

    if (!data || data.length === 0) break;
    allRows.push(...(data as T[]));

    if (data.length < SUPABASE_PAGE_SIZE) break;
    from += SUPABASE_PAGE_SIZE;
  }

  return allRows;
}

// Action to get the main overview stats (Gaza, West Bank, Summary)
export async function getOverviewStats(): Promise<OverviewStatsResult | null> {
  const supabase = createPublicClient();

  const [
    summaryRes,
    mainGazaStatsRes,
    secondaryGazaStatsRes,
    wbStatsRes,
    famineStatsRes,
  ] = await Promise.all([
    supabase
      .from('dataset_summary')
      .select('gaza, west_bank')
      .eq('id', 'latest')
      .maybeSingle(),
    supabase
      .from('gaza_daily_casualties')
      .select('killed_cum, injured_cum, press_killed_cum, med_killed_cum, civdef_killed_cum')
      .order('date', { ascending: false })
      .limit(1),
    supabase
      .from('gaza_daily_casualties')
      .select('killed_children_cum, killed_women_cum')
      .not('killed_children_cum', 'is', null)
      .not('killed_women_cum', 'is', null)
      .order('date', { ascending: false })
      .limit(1),
    supabase
      .from('west_bank_daily_casualties')
      .select('killed_cum, settler_attacks_cum')
      .order('date', { ascending: false })
      .limit(1),
    supabase
      .from('gaza_daily_casualties')
      .select('child_famine_cum')
      .not('child_famine_cum', 'is', null)
      .order('date', { ascending: false })
      .limit(1),
  ]);

  const { data: summaryData, error: summaryError } = summaryRes;
  const { data: mainGazaData, error: mainGazaError } = mainGazaStatsRes;
  const { data: secondaryGazaData, error: secondaryGazaError } = secondaryGazaStatsRes;
  const { data: wbData, error: wbError } = wbStatsRes;
  const { data: famineData, error: famineError } = famineStatsRes;

  if (summaryError) console.error('Error fetching dataset summary:', summaryError);
  if (mainGazaError) console.error('Error fetching Gaza main stats:', mainGazaError);
  if (secondaryGazaError) console.error('Error fetching Gaza secondary stats:', secondaryGazaError);
  if (wbError) console.error('Error fetching West Bank stats:', wbError);
  if (famineError) console.error('Error fetching famine stats:', famineError);

  if (mainGazaError && summaryError && wbError) {
    return null;
  }

  const latestMainGaza = mainGazaData?.[0];
  const latestSecondaryGaza = secondaryGazaData?.[0];
  const latestWb = wbData?.[0];
  const latestFamine = famineData?.[0];

  const gazaSummary = summaryData?.gaza as any;
  const wbSummary = summaryData?.west_bank as any;

  return {
    totalKilled: gazaSummary?.killed?.total ?? latestMainGaza?.killed_cum ?? 0,
    totalInjured: gazaSummary?.injured?.total ?? latestMainGaza?.injured_cum ?? 0,
    childrenKilled: gazaSummary?.killed?.children ?? latestSecondaryGaza?.killed_children_cum ?? 0,
    womenKilled: gazaSummary?.killed?.women ?? latestSecondaryGaza?.killed_women_cum ?? 0,
    killedInWestBank: wbSummary?.killed?.total ?? latestWb?.killed_cum ?? 0,
    childFamine: gazaSummary?.famine?.children ?? latestFamine?.child_famine_cum ?? 0,
    pressKilled: gazaSummary?.killed?.press ?? latestMainGaza?.press_killed_cum ?? 0,
    medicalKilled: gazaSummary?.killed?.medical ?? latestMainGaza?.med_killed_cum ?? 0,
    civilDefenceKilled: gazaSummary?.killed?.civil_defence ?? latestMainGaza?.civdef_killed_cum ?? 0,
    settlerAttacks: wbSummary?.settler_attacks ?? latestWb?.settler_attacks_cum ?? 0,
  };
}

// Action to get Lebanon overview stats
export async function getLebanonOverviewStats(): Promise<LebanonOverviewStatsResult | null> {
  const supabase = createPublicClient();

  const [summaryRes, lebanonLatestRes, lebanonCountRes] = await Promise.all([
    supabase
      .from('dataset_summary')
      .select('lebanon')
      .eq('id', 'latest')
      .maybeSingle(),
    supabase
      .from('lebanon_daily_casualties')
      .select('date, killed_cum, injured_cum')
      .order('date', { ascending: false })
      .limit(1),
    supabase
      .from('lebanon_daily_casualties')
      .select('*', { count: 'exact', head: true }),
  ]);

  if (summaryRes.error && lebanonLatestRes.error) {
    console.error('Error fetching Lebanon overview stats:', summaryRes.error || lebanonLatestRes.error);
    return null;
  }

  const lebanonSummary = summaryRes.data?.lebanon as any;
  const latestLebanon = lebanonLatestRes.data?.[0];

  return {
    killedInLebanon: lebanonSummary?.killed?.total ?? latestLebanon?.killed_cum ?? 0,
    injuredInLebanon: lebanonSummary?.injured?.total ?? latestLebanon?.injured_cum ?? 0,
    reports: lebanonSummary?.reports ?? lebanonCountRes.count ?? 0,
    firstReport: lebanonSummary?.first_report ?? null,
    lastUpdate: lebanonSummary?.last_update ?? latestLebanon?.date ?? null,
  };
}

// Action to get ALL Gaza cumulative timeline chart rows (paginated beyond 1,000 limit)
export async function getCumulativeCasualties() {
  return fetchAllOrderedRows<{ date: string; killed_cum: number | null }>(
    'gaza_daily_casualties',
    'date, killed_cum',
    'killed_cum'
  );
}

// Action to get ALL Lebanon cumulative timeline chart rows
export async function getLebanonCasualties() {
  return fetchAllOrderedRows<{
    date: string;
    killed_cum: number | null;
    injured_cum: number | null;
  }>('lebanon_daily_casualties', 'date, killed_cum, injured_cum', 'killed_cum');
}

// Action to get age distribution data
export async function getAgeDistribution() {
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc('get_age_distribution');

  if (error) {
    console.error('Error fetching age distribution:', error);
    return [];
  }
  return data;
}

// Action for Infrastructure Stats
export async function getInfrastructureStats() {
  const supabase = createPublicClient();

  const [latestInfraRes, latestMosquesDamagedRes] = await Promise.all([
    supabase
      .from('infrastructure_damaged')
      .select('*')
      .order('date', { ascending: false })
      .limit(1)
      .single(),
    supabase
      .from('infrastructure_damaged')
      .select('mosques_damaged')
      .not('mosques_damaged', 'is', null)
      .order('date', { ascending: false })
      .limit(1)
      .single(),
  ]);

  const { data: latestInfra, error: infraError } = latestInfraRes;
  const { data: latestMosquesDamaged, error: mosquesError } = latestMosquesDamagedRes;

  if (infraError) {
    console.error('Error fetching latest infrastructure data:', infraError);
  }
  if (mosquesError) {
    console.error('Error fetching latest mosques damaged data:', mosquesError);
  }

  const combinedData = latestInfra;

  if (
    combinedData &&
    combinedData.mosques_damaged === null &&
    latestMosquesDamaged?.mosques_damaged
  ) {
    combinedData.mosques_damaged = latestMosquesDamaged.mosques_damaged;
  }

  return {
    data: combinedData,
    error: infraError || mosquesError ? { infraError, mosquesError } : null,
  };
}
