import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const API_URLS = {
  gazaDaily: 'https://data.techforpalestine.org/api/v2/casualties_daily.min.json',
  westBankDaily: 'https://data.techforpalestine.org/api/v2/west_bank_daily.min.json',
  lebanonDaily: 'https://data.techforpalestine.org/api/v3/lebanon_casualties_daily.min.json',
  infrastructure: 'https://data.techforpalestine.org/api/v3/infrastructure-damaged.min.json',
  pressKilled: 'https://data.techforpalestine.org/api/v2/press_killed_in_gaza.min.json',
  killedInGaza: 'https://data.techforpalestine.org/api/v3/killed-in-gaza.min.json',
  summary: 'https://data.techforpalestine.org/api/v3/summary.min.json',
} as const;

const INSERT_BATCH_SIZE = 1000;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SECRET_KEY') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!supabaseUrl || !serviceKey) {
    return new Response(
      JSON.stringify({ error: 'Missing SUPABASE_URL or server secret key.' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }

  const supabase = createClient(supabaseUrl, serviceKey);
  console.log('Full dataset replacement sync started.');

  try {
    const counts = await Promise.all([
      syncGazaDaily(supabase),
      syncWestBankDaily(supabase),
      syncLebanonDaily(supabase),
      syncInfrastructure(supabase),
      syncPressKilled(supabase),
      syncSummary(supabase),
      syncMartyrs(supabase),
    ]);

    return new Response(
      JSON.stringify({
        message: 'All datasets replaced with latest data successfully.',
        counts: Object.assign({}, ...counts),
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Data sync failed:', message);
    return new Response(
      JSON.stringify({ error: message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: ${res.status} ${res.statusText}`);
  }
  return await res.json() as T;
}

async function replaceTableRows(
  supabase: SupabaseClient,
  tableName: string,
  rows: Record<string, unknown>[]
): Promise<number> {
  const { error: rpcError } = await supabase.rpc('clear_dataset_table', { target_table: tableName });
  if (rpcError) {
    throw new Error(`Failed to clear ${tableName}: ${rpcError.message}`);
  }

  for (let i = 0; i < rows.length; i += INSERT_BATCH_SIZE) {
    const batch = rows.slice(i, i + INSERT_BATCH_SIZE);
    const { error } = await supabase.from(tableName).insert(batch);
    if (error) {
      throw new Error(`Failed inserting batch into ${tableName}: ${error.message}`);
    }
  }

  console.log(`-> Replaced ${tableName}: ${rows.length} rows.`);
  return rows.length;
}

async function syncGazaDaily(supabase: SupabaseClient) {
  const data = await fetchJson<Record<string, any>[]>(API_URLS.gazaDaily);
  const mappedKeys = new Set([
    'report_date',
    'report_source',
    'report_period',
    'killed',
    'injured',
    'killed_cum',
    'injured_cum',
    'killed_children_cum',
    'killed_women_cum',
    'ext_killed',
    'ext_injured',
    'ext_killed_cum',
    'ext_injured_cum',
    'ext_killed_children_cum',
    'ext_killed_women_cum',
    'child_famine_cum',
    'famine_cum',
    'aid_seeker_killed_cum',
    'aid_seeker_injured_cum',
    'massacres_cum',
    'ext_massacres_cum',
    'civdef_killed_cum',
    'ext_civdef_killed_cum',
    'med_killed_cum',
    'ext_med_killed_cum',
    'press_killed_cum',
    'ext_press_killed_cum',
    'flash_source',
  ]);

  const rows = data.map((d) => {
    const extra_data: Record<string, unknown> = {};
    for (const key of Object.keys(d)) {
      if (!mappedKeys.has(key)) {
        extra_data[key] = d[key];
      }
    }
    return {
      date: d.report_date,
      report_source: d.report_source ?? null,
      report_period: d.report_period ?? null,
      killed: d.killed ?? d.ext_killed ?? null,
      injured: d.injured ?? d.ext_injured ?? null,
      killed_cum: d.killed_cum ?? d.ext_killed_cum ?? null,
      injured_cum: d.injured_cum ?? d.ext_injured_cum ?? null,
      killed_children_cum: d.killed_children_cum ?? d.ext_killed_children_cum ?? null,
      killed_women_cum: d.killed_women_cum ?? d.ext_killed_women_cum ?? null,
      child_famine_cum: d.child_famine_cum ?? null,
      famine_cum: d.famine_cum ?? null,
      aid_seeker_killed_cum: d.aid_seeker_killed_cum ?? null,
      aid_seeker_injured_cum: d.aid_seeker_injured_cum ?? null,
      massacres_cum: d.massacres_cum ?? d.ext_massacres_cum ?? null,
      civdef_killed_cum: d.civdef_killed_cum ?? d.ext_civdef_killed_cum ?? null,
      med_killed_cum: d.med_killed_cum ?? d.ext_med_killed_cum ?? null,
      press_killed_cum: d.press_killed_cum ?? d.ext_press_killed_cum ?? null,
      flash_source: d.flash_source ?? null,
      extra_data,
    };
  });

  const count = await replaceTableRows(supabase, 'gaza_daily_casualties', rows);
  return { gaza_daily_casualties: count };
}

async function syncWestBankDaily(supabase: SupabaseClient) {
  const data = await fetchJson<Record<string, any>[]>(API_URLS.westBankDaily);
  const rows = data.map((d) => ({
    date: d.report_date,
    killed_cum: d.killed_cum ?? d.verified?.killed_cum ?? null,
    injured_cum: d.injured_cum ?? d.verified?.injured_cum ?? null,
    killed_children_cum: d.killed_children_cum ?? d.verified?.killed_children_cum ?? null,
    injured_children_cum: d.injured_children_cum ?? d.verified?.injured_children_cum ?? null,
    verified_killed_cum: d.verified?.killed_cum ?? null,
    verified_injured_cum: d.verified?.injured_cum ?? null,
    verified_killed_children_cum: d.verified?.killed_children_cum ?? null,
    verified_injured_children_cum: d.verified?.injured_children_cum ?? null,
    settler_attacks_cum: d.settler_attacks_cum ?? null,
    displaced_households_cum: d.displaced_households_cum ?? null,
    displaced_persons_cum: d.displaced_persons_cum ?? null,
    displaced_children_cum: d.displaced_children_cum ?? null,
    flash_source: d.flash_source ?? null,
  }));

  const count = await replaceTableRows(supabase, 'west_bank_daily_casualties', rows);
  return { west_bank_daily_casualties: count };
}

async function syncLebanonDaily(supabase: SupabaseClient) {
  const data = await fetchJson<Record<string, any>[]>(API_URLS.lebanonDaily);
  const rows = data.map((d) => ({
    date: d.report_date,
    report_source: d.report_source ?? null,
    report_period: d.report_period ?? null,
    phase: d.phase ?? null,
    killed: d.killed ?? null,
    injured: d.injured ?? null,
    killed_cum: d.killed_cum ?? null,
    injured_cum: d.injured_cum ?? null,
    killed_cum_reported: d.killed_cum_reported ?? null,
    injured_cum_reported: d.injured_cum_reported ?? null,
  }));

  const count = await replaceTableRows(supabase, 'lebanon_daily_casualties', rows);
  return { lebanon_daily_casualties: count };
}

async function syncInfrastructure(supabase: SupabaseClient) {
  const data = await fetchJson<Record<string, any>[]>(API_URLS.infrastructure);
  const mappedApiKeys = new Set([
    'report_date',
    'residential',
    'civic_buildings',
    'educational_buildings',
    'places_of_worship',
  ]);

  const rows = data.map((d) => {
    const extra_data: Record<string, unknown> = {};
    for (const key of Object.keys(d)) {
      if (!mappedApiKeys.has(key)) {
        extra_data[key] = d[key];
      }
    }
    return {
      date: d.report_date,
      residential_units_destroyed: d.residential?.ext_destroyed ?? d.residential?.destroyed ?? null,
      government_buildings_destroyed: d.civic_buildings?.ext_destroyed ?? d.civic_buildings?.destroyed ?? null,
      educational_buildings_destroyed: d.educational_buildings?.ext_destroyed ?? d.educational_buildings?.destroyed ?? null,
      educational_buildings_damaged: d.educational_buildings?.ext_damaged ?? d.educational_buildings?.damaged ?? null,
      mosques_destroyed: d.places_of_worship?.ext_mosques_destroyed ?? d.places_of_worship?.mosques_destroyed ?? null,
      mosques_damaged: d.places_of_worship?.ext_mosques_damaged ?? d.places_of_worship?.mosques_damaged ?? null,
      churches_destroyed: d.places_of_worship?.ext_churches_destroyed ?? d.places_of_worship?.churches_destroyed ?? null,
      extra_data,
    };
  });

  const count = await replaceTableRows(supabase, 'infrastructure_damaged', rows);
  return { infrastructure_damaged: count };
}

async function syncPressKilled(supabase: SupabaseClient) {
  const data = await fetchJson<Record<string, any>[]>(API_URLS.pressKilled);
  const rows = data.map((d) => ({
    name: d.name ?? null,
    name_en: d.name_en,
    notes: d.notes ?? null,
  }));

  const count = await replaceTableRows(supabase, 'press_killed', rows);
  return { press_killed: count };
}

async function syncSummary(supabase: SupabaseClient) {
  const data = await fetchJson<Record<string, any>>(API_URLS.summary);
  const rows = [
    {
      id: 'latest',
      gaza: data.gaza ?? {},
      west_bank: data.west_bank ?? {},
      lebanon: data.lebanon ?? {},
      known_killed_in_gaza: data.known_killed_in_gaza ?? {},
      known_press_killed_in_gaza: data.known_press_killed_in_gaza ?? {},
      raw_data: data,
      updated_at: new Date().toISOString(),
    },
  ];

  const count = await replaceTableRows(supabase, 'dataset_summary', rows);
  return { dataset_summary: count };
}

async function syncMartyrs(supabase: SupabaseClient) {
  const raw = await fetchJson<unknown[][]>(API_URLS.killedInGaza);
  if (!Array.isArray(raw) || raw.length < 2) {
    throw new Error('killed-in-gaza.min.json returned empty or invalid payload.');
  }

  const header = raw[0].map(String);
  const idxId = header.indexOf('id');
  const idxEnName = header.indexOf('en_name');
  const idxArName = header.indexOf('ar_name');
  const idxAge = header.indexOf('age');
  const idxDob = header.indexOf('dob');
  const idxSex = header.indexOf('sex');
  const idxUpdate = header.indexOf('update');

  const rows: Record<string, unknown>[] = [];
  for (let i = 1; i < raw.length; i++) {
    const item = raw[i];
    const idNum = Number(item[idxId]);
    if (!Number.isFinite(idNum)) continue;

    const ageVal = item[idxAge];
    const dobVal = item[idxDob];
    const updateVal = idxUpdate >= 0 ? item[idxUpdate] : null;

    rows.push({
      id: idNum,
      en_name: item[idxEnName] ?? null,
      name: item[idxArName] ?? null,
      age: ageVal === null || ageVal === '' || ageVal === undefined ? null : Number(ageVal),
      dob: dobVal === null || dobVal === '' || dobVal === undefined ? null : String(dobVal),
      sex: item[idxSex] ?? null,
      update_num: updateVal === null || updateVal === '' || updateVal === undefined ? null : Number(updateVal),
    });
  }

  const count = await replaceTableRows(supabase, 'martyrs', rows);
  return { martyrs: count };
}
